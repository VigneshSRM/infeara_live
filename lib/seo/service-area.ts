/**
 * The verified service area for Infeara's service pages.
 *
 * Chennai is the operating base, not a public office address. Infeara serves
 * organisations across India through remote management and onsite work where
 * physical access is required. Keep this separate from Organization address
 * data: the company has no public office address.
 */
export const serviceArea = [
  { "@type": "City", name: "Chennai" },
  { "@type": "AdministrativeArea", name: "Tamil Nadu" },
  { "@type": "Country", name: "India" },
] as const;
