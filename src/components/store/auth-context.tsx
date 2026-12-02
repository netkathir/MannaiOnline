"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";

import { DEMO_CUSTOMER_PASSWORD } from "@/data/mock-customers";
import { useCollection, useHydrated } from "@/hooks/use-collection";
import { usePersistedJson } from "@/hooks/use-persisted-json";
import {
  COLLECTIONS,
  CUSTOMER_SESSION_KEY,
  nowIso,
} from "@/lib/frontend-services/collections";
import {
  EMPTY_VERIFICATION_STORE,
  VERIFICATION_KEY,
  checkVerificationCode,
  newVerificationEntry,
  verificationKey,
  type VerificationStore,
} from "@/lib/frontend-services/email-verification";
import { NOT_SERVICEABLE_MESSAGE, isServiceablePincode } from "@/lib/frontend-services/pincodes";
import {
  EMAIL_PATTERN,
  isValidMobileNumber,
  sanitizeMobileNumber,
} from "@/lib/frontend-services/validation";
import type { Address, Customer } from "@/types/commerce";

/**
 * Simulated customer authentication (Phase 1). The session is only a customer id
 * in localStorage. Passwords are kept unhashed in this browser for the demo;
 * accounts without one use the demo password.
 *
 * Registration needs email verification: the account is created unverified and
 * can sign in only after the emailed code is confirmed. The code is shown on the
 * verification screen because no email can be sent from the browser.
 */

type Result =
  { ok: true } | { ok: false; error: string; needsVerification?: boolean };

interface AuthValue {
  customer: Customer | null;
  ready: boolean;
  signIn: (email: string, password: string) => Result;
  register: (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
    pincode: string;
  }) => Result;
  /** Issues a fresh verification code for the email address. */
  sendVerificationCode: (email: string) => void;
  /** The code currently issued for the email (demo display only), or null if none or expired. */
  pendingCode: (email: string) => string | null;
  /** Confirms the code, marks the email verified and signs the customer in. */
  verifyEmail: (email: string, code: string) => Result;
  signOut: () => void;
  updateProfile: (changes: Pick<Customer, "name" | "phone">) => Result;
  saveAddress: (
    address: Omit<Address, "id" | "isDefault"> & { id?: string },
  ) => Address | null;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessionId, updateSession] = usePersistedJson<string | null>(
    CUSTOMER_SESSION_KEY,
    null,
  );
  const [verification, updateVerification] =
    usePersistedJson<VerificationStore>(
      VERIFICATION_KEY,
      EMPTY_VERIFICATION_STORE,
    );
  const customers = useCollection(COLLECTIONS.customers);
  const { items: pincodes } = useCollection(COLLECTIONS.pincodes);
  const ready = useHydrated();
  const customer = useMemo(
    () => customers.items.find((c) => c.id === sessionId) ?? null,
    [customers.items, sessionId],
  );

  const signIn = useCallback<AuthValue["signIn"]>(
    (email, password) => {
      const found = customers.items.find(
        (c) => c.email.toLowerCase() === email.trim().toLowerCase(),
      );
      if (!found || password !== (found.password ?? DEMO_CUSTOMER_PASSWORD))
        return { ok: false, error: "Invalid email or password." };
      if (found.status !== "Active")
        return {
          ok: false,
          error: "This account is inactive. Please contact support.",
        };
      if (!found.emailVerified)
        return {
          ok: false,
          error: "Please verify your email address to sign in.",
          needsVerification: true,
        };
      updateSession(() => found.id);
      return { ok: true };
    },
    [customers.items, updateSession],
  );

  const sendVerificationCode = useCallback<AuthValue["sendVerificationCode"]>(
    (email) =>
      updateVerification((cur) => ({
        ...cur,
        [verificationKey(email)]: newVerificationEntry(),
      })),
    [updateVerification],
  );

  const pendingCode = useCallback<AuthValue["pendingCode"]>(
    (email) => {
      const entry = verification[verificationKey(email)];
      return entry && Date.now() <= entry.expiresAt ? entry.code : null;
    },
    [verification],
  );

  const verifyEmail = useCallback<AuthValue["verifyEmail"]>(
    (email, code) => {
      const found = customers.items.find(
        (c) => c.email.toLowerCase() === email.trim().toLowerCase(),
      );
      if (!found)
        return {
          ok: false,
          error: "No account was found for this email address.",
        };
      const check = checkVerificationCode(verification, email, code);
      if (check === "none")
        return {
          ok: false,
          error: "No code has been issued. Request a new code.",
        };
      if (check === "expired")
        return {
          ok: false,
          error: "This code has expired. Request a new code.",
        };
      if (check === "wrong")
        return {
          ok: false,
          error: "That code is not correct. Please try again.",
        };
      customers.patch(found.id, { emailVerified: true });
      updateVerification((cur) => {
        const { [verificationKey(email)]: _used, ...rest } = cur;
        return rest;
      });
      if (found.status === "Active") updateSession(() => found.id);
      return { ok: true };
    },
    [customers, verification, updateVerification, updateSession],
  );

  const register = useCallback<AuthValue["register"]>(
    (data) => {
      const firstName = data.firstName.trim();
      const lastName = data.lastName.trim();
      const email = data.email.trim();
      const phone = sanitizeMobileNumber(data.phone);
      if (!firstName) return { ok: false, error: "First name is required." };
      if (!lastName) return { ok: false, error: "Last name is required." };
      if (!EMAIL_PATTERN.test(email))
        return { ok: false, error: "Enter a valid email address." };
      if (!isValidMobileNumber(phone))
        return {
          ok: false,
          error: "Enter a valid 10-digit phone number (numbers only).",
        };
      const pincode = data.pincode.trim();
      if (!isServiceablePincode(pincode, pincodes))
        return { ok: false, error: NOT_SERVICEABLE_MESSAGE };
      if (
        customers.items.some(
          (c) => c.email.toLowerCase() === email.toLowerCase(),
        )
      ) {
        return {
          ok: false,
          error: "An account with this email already exists.",
        };
      }
      const created = customers.create("CUS-", {
        name: `${firstName} ${lastName}`,
        firstName,
        lastName,
        email,
        phone,
        status: "Active",
        emailVerified: false,
        password: data.password,
        pincode,
        addresses: [],
        createdAt: nowIso(),
      });
      // The customer signs in only after confirming the emailed code.
      sendVerificationCode(created.email);
      return { ok: true };
    },
    [customers, pincodes, sendVerificationCode],
  );

  const signOut = useCallback(() => updateSession(() => null), [updateSession]);

  const updateProfile = useCallback<AuthValue["updateProfile"]>(
    (changes) => {
      if (!customer) return { ok: false, error: "No account is signed in." };
      const name = changes.name.trim();
      const phone = sanitizeMobileNumber(changes.phone);
      if (name.length < 2) return { ok: false, error: "Name is required." };
      if (!isValidMobileNumber(phone))
        return {
          ok: false,
          error: "Enter a valid 10-digit phone number (numbers only).",
        };
      customers.patch(customer.id, { name, phone });
      return { ok: true };
    },
    [customer, customers],
  );

  const saveAddress = useCallback<AuthValue["saveAddress"]>(
    (input) => {
      if (!customer) return null;
      const phone = sanitizeMobileNumber(input.phone);
      if (!isValidMobileNumber(phone)) return null;
      const existing = customer.addresses;
      const uniqueId = input.id ?? `ADR-${Date.now().toString(36)}`;
      const address: Address = {
        ...input,
        phone,
        country: input.country?.trim() || "India",
        id: uniqueId,
        isDefault:
          existing.find((a) => a.id === input.id)?.isDefault ??
          existing.length === 0,
      };
      const next = input.id
        ? existing.map((a) => (a.id === input.id ? address : a))
        : [...existing, address];
      customers.patch(customer.id, { addresses: next });
      return address;
    },
    [customer, customers],
  );

  const deleteAddress = useCallback(
    (id: string) => {
      if (!customer) return;
      const next = customer.addresses.filter((a) => a.id !== id);
      if (next.length && !next.some((a) => a.isDefault))
        next[0] = { ...next[0]!, isDefault: true };
      customers.patch(customer.id, { addresses: next });
    },
    [customer, customers],
  );

  const setDefaultAddress = useCallback(
    (id: string) => {
      if (!customer) return;
      customers.patch(customer.id, {
        addresses: customer.addresses.map((a) => ({
          ...a,
          isDefault: a.id === id,
        })),
      });
    },
    [customer, customers],
  );

  const value = useMemo(
    () => ({
      customer,
      ready,
      signIn,
      register,
      sendVerificationCode,
      pendingCode,
      verifyEmail,
      signOut,
      updateProfile,
      saveAddress,
      deleteAddress,
      setDefaultAddress,
    }),
    [
      customer,
      ready,
      signIn,
      register,
      sendVerificationCode,
      pendingCode,
      verifyEmail,
      signOut,
      updateProfile,
      saveAddress,
      deleteAddress,
      setDefaultAddress,
    ],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
