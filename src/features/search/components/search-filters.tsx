import { getTranslations } from "next-intl/server";
import { FieldLabel, Input, Select } from "@/components/ui/form-controls";
import type { SpecialtySummary } from "@/features/doctors/types";
import { listActiveInsurers } from "@/features/insurance/insurance-repository";
import { countryCodes } from "@/lib/countries";
import { FilterForm } from "./filter-form";
import {
  consultationTypes,
  doctorLanguageCodes,
  sortOptions,
  type SearchCriteria,
} from "../search-criteria";

type SearchFiltersProps = {
  criteria: SearchCriteria;
  specialties: SpecialtySummary[];
  cities: { slug: string; name: string; countryCode: string }[];
};

export async function SearchFilters({ criteria, specialties, cities }: SearchFiltersProps) {
  const [t, common, countries, insurers] = await Promise.all([
    getTranslations("Search"),
    getTranslations("Common"),
    getTranslations("Countries"),
    listActiveInsurers(),
  ]);

  return (
    <FilterForm
      label={t("filtersHeading")}
      applyLabel={t("apply")}
      clearLabel={t("clear")}
      pendingLabel={t("searching")}
    >
      <div>
        <FieldLabel htmlFor="filter-q">{t("queryLabel")}</FieldLabel>
        <Input
          id="filter-q"
          name="q"
          type="search"
          maxLength={80}
          defaultValue={criteria.q ?? ""}
          autoComplete="off"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
        <div>
          <FieldLabel htmlFor="filter-country">{t("country")}</FieldLabel>
          <Select id="filter-country" name="country" defaultValue={criteria.country ?? ""}>
            <option value="">{t("anyCountry")}</option>
            {countryCodes.map((code) => (
              <option key={code} value={code}>
                {countries(code)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <FieldLabel htmlFor="filter-city">{t("city")}</FieldLabel>
          <Select id="filter-city" name="city" defaultValue={criteria.city ?? ""}>
            <option value="">{t("anyCity")}</option>
            {countryCodes.map((code) => (
              <optgroup key={code} label={countries(code)}>
                {cities
                  .filter((city) => city.countryCode === code)
                  .map((city) => (
                    <option key={city.slug} value={city.slug}>
                      {city.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </Select>
        </div>
        <div>
          <FieldLabel htmlFor="filter-specialty">{t("specialty")}</FieldLabel>
          <Select id="filter-specialty" name="specialty" defaultValue={criteria.specialty ?? ""}>
            <option value="">{t("anySpecialty")}</option>
            {specialties.map((specialty) => (
              <option key={specialty.slug} value={specialty.slug}>
                {specialty.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <FieldLabel htmlFor="filter-language">{t("language")}</FieldLabel>
          <Select id="filter-language" name="language" defaultValue={criteria.language ?? ""}>
            <option value="">{t("anyLanguage")}</option>
            {doctorLanguageCodes.map((code) => (
              <option key={code} value={code}>
                {common(`languages.${code}`)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <FieldLabel htmlFor="filter-type">{t("visitType")}</FieldLabel>
          <Select id="filter-type" name="type" defaultValue={criteria.type ?? ""}>
            <option value="">{t("anyType")}</option>
            {consultationTypes.map((type) => (
              <option key={type} value={type}>
                {common(`consultationType.${type}`)}
              </option>
            ))}
          </Select>
        </div>
        <fieldset className="col-span-2 lg:col-span-1">
          <legend className="mb-1 text-sm font-semibold text-ink">{t("priceRange")}</legend>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <FieldLabel htmlFor="filter-min-price" className="sr-only">
                {t("minPrice")}
              </FieldLabel>
              <Input
                id="filter-min-price"
                name="minPrice"
                type="number"
                inputMode="numeric"
                min={0}
                max={10000}
                placeholder={t("minPrice")}
                defaultValue={criteria.minPrice ?? ""}
              />
            </div>
            <div>
              <FieldLabel htmlFor="filter-max-price" className="sr-only">
                {t("maxPrice")}
              </FieldLabel>
              <Input
                id="filter-max-price"
                name="maxPrice"
                type="number"
                inputMode="numeric"
                min={0}
                max={10000}
                placeholder={t("maxPrice")}
                defaultValue={criteria.maxPrice ?? ""}
              />
            </div>
          </div>
        </fieldset>
        <div>
          <FieldLabel htmlFor="filter-insurer">{t("insurer")}</FieldLabel>
          <Select id="filter-insurer" name="insurer" defaultValue={criteria.insurer ?? ""}>
            <option value="">{t("anyInsurer")}</option>
            {insurers.map((insurer) => (
              <option key={insurer.slug} value={insurer.slug}>
                {insurer.name}
              </option>
            ))}
          </Select>
          <p className="mt-1 text-xs text-ink-muted">{t("insurerNotice")}</p>
        </div>
        <div>
          <FieldLabel htmlFor="filter-date">{t("availableOn")}</FieldLabel>
          <Input id="filter-date" name="date" type="date" defaultValue={criteria.date ?? ""} />
        </div>
        <div>
          <FieldLabel htmlFor="filter-sort">{t("sortBy")}</FieldLabel>
          <Select id="filter-sort" name="sort" defaultValue={criteria.sort}>
            {sortOptions.map((option) => (
              <option key={option} value={option}>
                {t(`sort.${option}`)}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-ink">
        <input
          type="checkbox"
          name="verified"
          value="1"
          defaultChecked={criteria.verified === "1"}
          className="size-5 accent-navy"
        />
        {t("verifiedOnly")}
      </label>
    </FilterForm>
  );
}
