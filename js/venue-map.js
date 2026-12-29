// Location editor: "use my location" or a Google place search; the map with a fixed centre pin
// appears only once a location is chosen. Moving the map writes "lat,lng" into the hidden map_url
// field (and picking a place fills the venue name/address when they are empty).
(function () {
  const $ = (s) => document.querySelector(s);
  const field = $("[name=map_url]");
  const nameF = $("[name=venue_name]");
  const addrF = $("[name=venue_address]");
  const out = $("#llOut");
  const wrap = $("#pickWrap");
  const M = window.VENUE_MSG || {};
  let map = null, MapCls = null, pending = null;

  function parseLL(v) {
    const m = String(v || "").match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/) || String(v || "").match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null;
  }
  function setLL(lat, lng) {
    const v = lat.toFixed(6) + "," + lng.toFixed(6);
    field.value = v;
    if (out) out.textContent = v;
    field.dispatchEvent(new Event("change", { bubbles: true })); // autosave
  }
  // Show the map (creating it the first time) centred on a location.
  function showAt(ll, zoom) {
    if (wrap) wrap.hidden = false;
    if (!MapCls) { pending = ll; return; }
    if (!map) {
      map = new MapCls(document.getElementById("pickMap"), {
        center: ll, zoom: zoom || 17,
        mapTypeControl: false, streetViewControl: false, fullscreenControl: false, clickableIcons: false,
        gestureHandling: "greedy",
      });
      let userMoved = false;
      map.addListener("dragstart", () => (userMoved = true));
      map.addListener("idle", () => { if (!userMoved) return; const c = map.getCenter(); setLL(c.lat(), c.lng()); });
    } else { map.setCenter(ll); map.setZoom(zoom || 17); }
  }

  window.setPickerSpot = (lat, lng) => showAt({ lat, lng }, 17); // a pasted Google Maps link moves the picker there
  const myLoc = $("#myLoc");
  if (myLoc) myLoc.addEventListener("click", () => {
    if (!navigator.geolocation) return window.appAlert(M.noLoc);
    myLoc.disabled = true;
    navigator.geolocation.getCurrentPosition((p) => {
      myLoc.disabled = false;
      setLL(p.coords.latitude, p.coords.longitude);
      if (wrap) showAt({ lat: p.coords.latitude, lng: p.coords.longitude }, 17);
    }, () => { myLoc.disabled = false; window.appAlert(M.noLoc); }, { enableHighAccuracy: true, timeout: 10000 });
  });

  const box = $("#mapPicker");
  if (!box || !box.dataset.key) return; // no Google Maps key: only the link and "I'm here" tabs

  window.__kiMapInit = async function () {
    try {
      MapCls = (await google.maps.importLibrary("maps")).Map;
      const places = await google.maps.importLibrary("places");
      const start = parseLL(field.value);
      if (pending) showAt(pending); else if (start) showAt(start, 17);

      // Place search (Places API New)
      const ac = new places.PlaceAutocompleteElement({ includedRegionCodes: ["kh"] });
      ac.style.width = "100%";
      ac.style.colorScheme = "light";
      document.getElementById("placeSearch").appendChild(ac);
      const usePlace = async (place) => {
        if (!place) return;
        try { await place.fetchFields({ fields: ["displayName", "formattedAddress", "location"] }); } catch (e) { console.error(e); window.appAlert(M.mapErr); return; } // connection lost
        if (!place.location) return;
        const lat = place.location.lat(), lng = place.location.lng();
        setLL(lat, lng);
        showAt({ lat, lng }, 17);
        if (nameF && !nameF.value.trim() && place.displayName) nameF.value = place.displayName;
        if (addrF && !addrF.value.trim() && place.formattedAddress) addrF.value = place.formattedAddress;
      };
      ac.addEventListener("gmp-select", (e) => usePlace(e.placePrediction && e.placePrediction.toPlace()));
      ac.addEventListener("gmp-placeselect", (e) => usePlace(e.place)); // older event name
    } catch (e) {
      console.error(e);
      box.insertAdjacentHTML("afterbegin", '<p class="notice small">' + M.mapErr + "</p>");
    }
  };
  const s = document.createElement("script");
  s.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(box.dataset.key) +
    "&v=weekly&loading=async&callback=__kiMapInit&region=KH&language=" + (box.dataset.lang === "en" ? "en" : "km");
  s.async = true;
  s.onerror = () => box.insertAdjacentHTML("afterbegin", '<p class="notice small">' + M.mapErr + "</p>");
  window.gm_authFailure = () => box.insertAdjacentHTML("afterbegin", '<p class="notice small">' + M.mapErr + "</p>");
  document.head.appendChild(s);
})();
