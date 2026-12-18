export function convertLatLng(latitude: number, longitude: number) {
  function format(value: number, isLatitude: boolean) {
    const abs = Math.abs(value);
    const deg = Math.floor(abs);
    const minNotTrunc = (abs - deg) * 60;
    const min = Math.floor(minNotTrunc);
    const sec = Math.floor((minNotTrunc - min) * 60);

    const dir = isLatitude
      ? value >= 0 ? "N" : "S"
      : value >= 0 ? "E" : "W";

    return `${deg}${dir}${String(min).padStart(2, "0")}'${String(sec).padStart(2, "0")}`;
  }

  return {
    latitude: format(latitude, true),
    longitude: format(longitude, false)
  };
}
