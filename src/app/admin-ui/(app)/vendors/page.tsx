"use client";

import { ResourceManager } from "@/components/admin/resource-manager";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import type { Vendor } from "@/types/commerce";

export default function VendorsPage() {
  return (
    <ResourceManager<Vendor>
      title="Vendors"
      singular="Vendor"
      description="Maintain supplier / vendor information."
      collection={COLLECTIONS.vendors}
      idPrefix="VEN-"
      editOnly
      formSize="lg"
      defaults={{
        name: "",
        vendorPoc: "",
        officePhone: "",
        mobileNumber: "",
        alternativeMobile: "",
        email: "",
        addressLine1: "",
        addressLine2: "",
        city: "",
        state: "",
        country: "India",
        pincode: "",
        gstNumber: "",
        bankName: "",
        accountNumber: "",
        ifscCode: "",
        bankDetails: "",
        contactPerson: "",
        phone: "",
        gstin: "",
        status: "Active",
        createdAt: "",
      }}
      fields={[
        {
          name: "name",
          label: "Vendor Name",
          type: "text",
          required: true,
          wide: true,
        },

        { name: "contact-heading", label: "Contact Details", type: "heading" },
        { name: "vendorPoc", label: "Vendor Contact Name", type: "text" },
        { name: "email", label: "Email Address", type: "email" },
        {
          name: "mobileNumber",
          label: "Phone Number",
          type: "tel",
          required: true,
          digitsOnly: true,
          exactLength: 10,
          placeholder: "10-digit mobile number",
        },
        {
          name: "officePhone",
          label: "Office Number",
          type: "tel",
          digitsOnly: true,
          exactLength: 10,
          placeholder: "10-digit office number",
        },
        {
          name: "alternativeMobile",
          label: "Alternate Number",
          type: "tel",
          digitsOnly: true,
          exactLength: 10,
          placeholder: "10-digit alternate number",
        },

        { name: "address-heading", label: "Address Details", type: "heading" },
        {
          name: "addressLine1",
          label: "Address Line 1",
          type: "text",
          required: true,
          wide: true,
        },
        {
          name: "addressLine2",
          label: "Address Line 2",
          type: "text",
          wide: true,
        },
        { name: "city", label: "City", type: "text", required: true },
        { name: "state", label: "State", type: "text", required: true },
        { name: "country", label: "Country", type: "text", required: true },
        {
          name: "pincode",
          label: "PIN Code",
          type: "text",
          required: true,
          digitsOnly: true,
          exactLength: 6,
          placeholder: "6-digit PIN code",
        },
        {
          name: "gstNumber",
          label: "GST Number",
          type: "text",
          gstin: true,
          required: true,
          maxLength: 15,
          placeholder: "33AAFCG1234L1Z5",
          hint: "15-character Indian GSTIN",
        },

        { name: "bank-heading", label: "Bank Details", type: "heading" },
        { name: "bankName", label: "Bank Name", type: "text" },
        {
          name: "accountNumber",
          label: "Account Number",
          type: "text",
          digitsOnly: true,
          minLength: 9,
          maxLength: 18,
          hint: "9 to 18 digits",
        },
        {
          name: "ifscCode",
          label: "IFSC Code",
          type: "text",
          maxLength: 11,
          pattern: /^[A-Z]{4}0[A-Z0-9]{6}$/,
          patternMessage:
            "Enter a valid 11-character IFSC code (e.g. SBIN0001234).",
          placeholder: "SBIN0001234",
          serialize: (value) => String(value ?? ""),
          parse: (text) => text.trim().toUpperCase(),
        },
        {
          name: "bankDetails",
          label: "Additional Bank Details",
          type: "text",
          wide: true,
        },
      ]}
      prepare={(d, mode) => {
        const next = {
          ...d,
          contactPerson: d.vendorPoc,
          phone: d.mobileNumber || d.officePhone,
          gstin: d.gstNumber,
        };
        return mode === "create"
          ? { ...next, createdAt: new Date().toISOString() }
          : next;
      }}
      validate={(d, mode, all) => {
        if (
          all.some(
            (v) =>
              v.name.toLowerCase() === d.name.toLowerCase() &&
              (mode === "create" || v.id !== d.id),
          )
        ) {
          return "A vendor with this name already exists.";
        }
        return null;
      }}
      columns={[
        {
          id: "name",
          header: "Vendor Name",
          sortValue: (r) => r.name,
          cell: (r) => <span className="font-medium">{r.name}</span>,
        },
        {
          id: "poc",
          header: "Vendor Contact Name",
          sortValue: (r) => r.vendorPoc || r.contactPerson,
          cell: (r) => r.vendorPoc || r.contactPerson || "-",
        },
        {
          id: "phone",
          header: "Phone Number",
          cell: (r) => r.mobileNumber || r.phone || "-",
        },
        {
          id: "gst",
          header: "GST Number",
          cell: (r) => r.gstNumber || r.gstin || "-",
        },
      ]}
      searchText={(r) =>
        [
          r.name,
          r.vendorPoc || r.contactPerson,
          r.email,
          r.officePhone,
          r.mobileNumber || r.phone,
          r.alternativeMobile,
          r.addressLine1,
          r.addressLine2,
          r.city,
          r.state,
          r.country,
          r.pincode,
          r.gstNumber || r.gstin,
          r.bankName,
          r.accountNumber,
          r.ifscCode,
          r.bankDetails,
        ].join(" ")
      }
      exportName="vendors"
      exportRow={(r) => ({
        ID: r.id,
        "Vendor Name": r.name,
        "Vendor Contact Name": r.vendorPoc || r.contactPerson,
        "Email Address": r.email,
        "Phone Number": r.mobileNumber || r.phone,
        "Office Number": r.officePhone,
        "Alternate Number": r.alternativeMobile,
        "Address Line 1": r.addressLine1,
        "Address Line 2": r.addressLine2,
        City: r.city,
        State: r.state,
        Country: r.country,
        "PIN Code": r.pincode,
        "GST Number": r.gstNumber || r.gstin,
        "Bank Name": r.bankName,
        "Account Number": r.accountNumber,
        "IFSC Code": r.ifscCode,
        "Additional Bank Details": r.bankDetails,
      })}
    />
  );
}
