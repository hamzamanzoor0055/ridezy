import { cx } from '@/lib/format'
import { SelectField } from '@/components/ui/Field'
import UniversitySelect from '@/components/ui/UniversitySelect'
import { CITY_NAMES, getUniversities } from '@/data/locations'

/**
 * The city + university pair every account and ride is filed under. The
 * university list follows the selected city; the parent clears `university`
 * when the chosen city no longer offers it (see handleCityChange callers).
 */
export default function CampusFields({ city, university, onCityChange, onUniversityChange, errors = {}, className }) {
  const universities = getUniversities(city)

  return (
    <div className={cx('grid gap-4 sm:grid-cols-2', className)}>
      <SelectField
        label="City"
        required
        placeholder="Select your city"
        value={city}
        onChange={(event) => onCityChange(event.target.value)}
        error={errors.city}
      >
        {CITY_NAMES.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </SelectField>
      <UniversitySelect
        label="University / Campus"
        required
        placeholder={city ? 'Select your campus' : 'Pick a city first'}
        options={universities}
        value={university}
        onChange={onUniversityChange}
        disabled={!city}
        error={errors.university}
      />
    </div>
  )
}
