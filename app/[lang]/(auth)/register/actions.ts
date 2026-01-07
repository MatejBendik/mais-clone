"use server";

import { createServerClient } from "@/lib/supabase/server";
import { registerSchema } from "@/lib/validators/profile";

export async function register(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const full_name = formData.get("full_name") as string;

  // Validate input (confirmPassword not needed on server)
  const validation = registerSchema.safeParse({
    email,
    password,
    confirmPassword: password, // dummy for validation
    full_name,
  });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  const supabase = await createServerClient();

  // Sign up the user with metadata
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: validation.data.email,
    password: validation.data.password,
    options: {
      data: {
        full_name: validation.data.full_name,
      },
    },
  });

  if (authError) {
    return {
      error: authError.message,
    };
  }

  if (!authData.user) {
    return {
      error: "Failed to create user",
    };
  }

  // Profile will be auto-created by database trigger
  return {
    success: true,
  };
}
