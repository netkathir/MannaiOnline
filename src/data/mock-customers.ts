import type { Address, Customer } from "@/types/commerce";

const addr = (
  id: string,
  label: string,
  fullName: string,
  phone: string,
  line1: string,
  city: string,
  state: string,
  pincode: string,
  isDefault = false,
): Address => ({
  id,
  label,
  addressType: label === "Office" ? "Office" : "Home",
  fullName,
  phone,
  line1,
  line2: "",
  city,
  state,
  country: "India",
  pincode,
  isDefault,
});

const cu = (
  n: number,
  name: string,
  email: string,
  phone: string,
  city: string,
  state: string,
  pincode: string,
  status: Customer["status"] = "Active",
): Customer => ({
  id: `CUS-${String(n).padStart(3, "0")}`,
  name,
  email,
  phone,
  status,
  emailVerified: n !== 7,
  addresses: [
    addr(
      `ADR-${n}01`,
      "Home",
      name,
      phone,
      `${12 + n}, Gandhi Nagar`,
      city,
      state,
      pincode,
      true,
    ),
  ],
  createdAt: `2026-0${(n % 8) + 1}-0${(n % 8) + 1}T08:00:00.000Z`,
});

/** Password of the seeded demo accounts, which store none of their own. */
export const DEMO_CUSTOMER_PASSWORD = "Customer@123";

/** Demo storefront account. */
export const DEMO_CUSTOMER_EMAIL = "customer@mannaionline.in";

export const MOCK_CUSTOMERS: Customer[] = [
  cu(
    1,
    "Adrian Fernandes",
    DEMO_CUSTOMER_EMAIL,
    "9876543210",
    "Chennai",
    "Tamil Nadu",
    "600042",
  ),
  cu(
    2,
    "Priya Raghavan",
    "priya.r@example.com",
    "9840012345",
    "Bengaluru",
    "Karnataka",
    "560034",
  ),
  cu(
    3,
    "Karthik Subramanian",
    "karthik.s@example.com",
    "9941123456",
    "Coimbatore",
    "Tamil Nadu",
    "641002",
  ),
  cu(
    4,
    "Sneha Kulkarni",
    "sneha.k@example.com",
    "9822233445",
    "Pune",
    "Maharashtra",
    "411045",
  ),
  cu(
    5,
    "Mohammed Rafi",
    "rafi.m@example.com",
    "9700456789",
    "Hyderabad",
    "Telangana",
    "500081",
  ),
  cu(
    6,
    "Lakshmi Narayanan",
    "lakshmi.n@example.com",
    "9444123987",
    "Madurai",
    "Tamil Nadu",
    "625002",
  ),
  cu(
    7,
    "Vikram Singh",
    "vikram.s@example.com",
    "9811122233",
    "Delhi",
    "Delhi",
    "110024",
    "Inactive",
  ),
  cu(
    8,
    "Green Valley Residents Association",
    "office@greenvalley.example.org",
    "9843255667",
    "Tiruchirappalli",
    "Tamil Nadu",
    "620002",
  ),
];
