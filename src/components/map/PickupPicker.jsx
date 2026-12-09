import { useRef, useState } from 'react'
import { reverseGeocode } from '@/lib/geocode'
import LocationSearchInput from './LocationSearchInput'
import { PickupPickerMap } from './Map'

/**
 * Search box + pin-drop map, shared by Post a Ride (driver start) and Ride
 * Details (passenger pickup).
 *  - typing shows live place suggestions; picking one fills the text, flies
 *    the map there and drops the pin;
 *  - "My Location" flies to the browser position, drops the pin and
 *    reverse-geocodes it into the text;
 *  - clicking / dragging the pin fills the text only if it is still empty.
 */
export default function PickupPicker({
  label,
  placeholder,
  hint,
  error,
  required,
  optional,
  text,
  onTextChange,
  pin,
  onPinChange,
  center,
  zoom,
  pinLabel,
  mapClassName,
  mapHint,
}) {
  const [flyTarget, setFlyTarget] = useState(null)
  const seq = useRef(0)
  const textRef = useRef(text)
  textRef.current = text

  const flyTo = (point) => setFlyTarget({ lat: point.lat, lng: point.lng, id: ++seq.current })

  const handleSelect = (place) => {
    onPinChange({ lat: place.lat, lng: place.lng })
    flyTo(place)
  }

  const handleLocated = async (point) => {
    onPinChange(point)
    flyTo(point)
    const name = await reverseGeocode(point.lat, point.lng)
    if (name) onTextChange(name)
  }

  const handleMapPick = async (point) => {
    onPinChange(point)
    if (textRef.current.trim()) return
    const name = await reverseGeocode(point.lat, point.lng)
    if (name && !textRef.current.trim()) onTextChange(name)
  }

  return (
    <>
      <LocationSearchInput
        label={label}
        placeholder={placeholder}
        hint={hint}
        error={error}
        required={required}
        optional={optional}
        value={text}
        onChange={onTextChange}
        onSelect={handleSelect}
      />
      <div className="mt-4">
        <PickupPickerMap
          center={center}
          zoom={zoom}
          value={pin}
          onChange={handleMapPick}
          onLocated={handleLocated}
          flyTarget={flyTarget}
          pinLabel={pinLabel}
          className={mapClassName}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-faint">{mapHint}</p>
        {pin && (
          <span className="chip tabular-nums">
            {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
          </span>
        )}
      </div>
    </>
  )
}
