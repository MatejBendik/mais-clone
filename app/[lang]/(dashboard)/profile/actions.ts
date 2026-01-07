"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validators/profile";
import type { ProfileUpdate } from "@/types/db";

export async function updateProfile(formData: FormData) {
  console.log("updateProfile called");
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("Auth error in updateProfile:", authError);
    return {
      error: "Unauthorized",
    };
  }

  console.log("User authenticated:", user.id);

  // Parse FormData into object
  const data: Record<string, unknown> = {};

  // Simple fields
  data.full_name = formData.get("full_name");
  data.phone = formData.get("phone");
  data.birth_date = formData.get("birth_date");
  data.email = formData.get("email");
  data.personal_email = formData.get("personal_email");
  data.program = formData.get("program");
  data.degree = formData.get("degree");
  data.year = formData.get("year");
  data.iban = formData.get("iban");
  data.bank_name = formData.get("bank_name");

  // Address permanent
  const ap_street = formData.get("address_permanent.street");
  const ap_city = formData.get("address_permanent.city");
  const ap_postalCode = formData.get("address_permanent.postalCode");
  const ap_country = formData.get("address_permanent.country");
  if (ap_street || ap_city || ap_postalCode || ap_country) {
    data.address_permanent = {
      street: ap_street,
      city: ap_city,
      postalCode: ap_postalCode,
      country: ap_country,
    };
  }

  // Address correspondence
  const ac_street = formData.get("address_correspondence.street");
  const ac_city = formData.get("address_correspondence.city");
  const ac_postalCode = formData.get("address_correspondence.postalCode");
  const ac_country = formData.get("address_correspondence.country");
  if (ac_street || ac_city || ac_postalCode || ac_country) {
    data.address_correspondence = {
      street: ac_street,
      city: ac_city,
      postalCode: ac_postalCode,
      country: ac_country,
    };
  }

  // Consents
  data.consents = {
    dataProcessing: formData.get("consents.dataProcessing") === "true",
    photoPublishing: formData.get("consents.photoPublishing") === "true",
    thirdPartySharing: formData.get("consents.thirdPartySharing") === "true",
    marketingCommunication:
      formData.get("consents.marketingCommunication") === "true",
  };

  // Validate with Zod
  const validation = profileSchema.safeParse(data);

  if (!validation.success) {
    console.error("Validation error:", validation.error.issues);
    return {
      error: validation.error.issues[0]?.message || "Validation failed",
    };
  }

  console.log("Validation successful, preparing updates...");

  // Prepare update object
  const updates: ProfileUpdate = {
    full_name: validation.data.full_name,
    phone: validation.data.phone || null,
    birth_date: validation.data.birth_date
      ? new Date(validation.data.birth_date).toISOString().split("T")[0]
      : null,
    email: validation.data.email || null,
    personal_email: validation.data.personal_email || null,
    program: validation.data.program || null,
    degree: validation.data.degree || null,
    year: validation.data.year || null,
    address_permanent: validation.data.address_permanent || null,
    address_correspondence: validation.data.address_correspondence || null,
    iban: validation.data.iban || null,
    bank_name: validation.data.bank_name || null,
    consents: validation.data.consents || null,
  };

  const { error: updateError } = await (supabase as any)
    .from("profiles")
    .update(updates)
    .eq("id", user.id);

  if (updateError) {
    console.error("Database update error:", updateError);
    return {
      error: updateError.message,
    };
  }

  console.log("Profile updated successfully");
  revalidatePath("/profile");

  return {
    success: true,
  };
}

export async function updateAvatarPath(avatarPath: string) {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: "Unauthorized",
    };
  }

  const { error: updateError } = await (supabase as any)
    .from("profiles")
    .update({ avatar_path: avatarPath })
    .eq("id", user.id);

  if (updateError) {
    return {
      error: updateError.message,
    };
  }

  revalidatePath("/profile");

  return {
    success: true,
  };
}
