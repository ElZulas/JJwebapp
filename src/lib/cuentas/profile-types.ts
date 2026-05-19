export type ShippingAddress = {
  attention?: string;
  street?: string;
  exterior?: string;
  interior?: string;
  colony?: string;
  postalCode?: string;
  city?: string;
  state?: string;
  country?: string;
};

export type AccountProfile = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  phone: string | null;
  shipping: ShippingAddress | null;
  updatedAtMs: number | null;
};

export const emptyShipping = (): ShippingAddress => ({
  attention: "",
  street: "",
  exterior: "",
  interior: "",
  colony: "",
  postalCode: "",
  city: "",
  state: "",
  country: "México",
});
