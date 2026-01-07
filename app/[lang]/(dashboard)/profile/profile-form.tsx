"use client";

import { useState, useRef, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSchema, type ProfileFormData } from "@/lib/validators/profile";
import { updateProfile, updateAvatarPath } from "./actions";
import { uploadAvatar } from "@/lib/supabase/storage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Camera, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import type { ProfileRow } from "@/types/db";

interface ProfileFormProps {
  profile: ProfileRow;
  userId: string;
  avatarUrl: string | null;
  userRoles?: string[];
}

export function ProfileForm({ profile, userId, avatarUrl, userRoles = [] }: ProfileFormProps) {
  const [isPending, startTransition] = useTransition();
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(avatarUrl);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema) as any,
    defaultValues: {
      full_name: profile.full_name || "",
      phone: profile.phone || "",
      birth_date: profile.birth_date || undefined,
      email: profile.email || "",
      personal_email: profile.personal_email || "",
      program: profile.program || "",
      degree: profile.degree || "",
      year: profile.year || "",
      address_permanent: profile.address_permanent || {
        street: "",
        city: "",
        postalCode: "",
        country: "",
      },
      address_correspondence: profile.address_correspondence || {
        street: "",
        city: "",
        postalCode: "",
        country: "",
      },
      iban: profile.iban || "",
      bank_name: profile.bank_name || "",
      consents: profile.consents || {
        dataProcessing: false,
        photoPublishing: false,
        thirdPartySharing: false,
        marketingCommunication: false,
      },
    },
  });

  const consents = watch("consents");

  const onSubmit = async (data: ProfileFormData) => {
    const formData = new FormData();

    // Append simple fields
    formData.append("full_name", data.full_name);
    if (data.phone) formData.append("phone", data.phone);
    if (data.birth_date) formData.append("birth_date", data.birth_date);
    if (data.email) formData.append("email", data.email);
    if (data.personal_email) formData.append("personal_email", data.personal_email);
    if (data.program) formData.append("program", data.program);
    if (data.degree) formData.append("degree", data.degree);
    if (data.year) formData.append("year", data.year);
    if (data.iban) formData.append("iban", data.iban);
    if (data.bank_name) formData.append("bank_name", data.bank_name);

    // Append address permanent
    if (data.address_permanent?.street)
      formData.append("address_permanent.street", data.address_permanent.street);
    if (data.address_permanent?.city)
      formData.append("address_permanent.city", data.address_permanent.city);
    if (data.address_permanent?.postalCode)
      formData.append(
        "address_permanent.postalCode",
        data.address_permanent.postalCode
      );
    if (data.address_permanent?.country)
      formData.append("address_permanent.country", data.address_permanent.country);

    // Append address correspondence
    if (data.address_correspondence?.street)
      formData.append(
        "address_correspondence.street",
        data.address_correspondence.street
      );
    if (data.address_correspondence?.city)
      formData.append("address_correspondence.city", data.address_correspondence.city);
    if (data.address_correspondence?.postalCode)
      formData.append(
        "address_correspondence.postalCode",
        data.address_correspondence.postalCode
      );
    if (data.address_correspondence?.country)
      formData.append(
        "address_correspondence.country",
        data.address_correspondence.country
      );

    // Append consents
    formData.append(
      "consents.dataProcessing",
      String(data.consents?.dataProcessing || false)
    );
    formData.append(
      "consents.photoPublishing",
      String(data.consents?.photoPublishing || false)
    );
    formData.append(
      "consents.thirdPartySharing",
      String(data.consents?.thirdPartySharing || false)
    );
    formData.append(
      "consents.marketingCommunication",
      String(data.consents?.marketingCommunication || false)
    );

    startTransition(async () => {
      try {
        const result = await updateProfile(formData);

        if (result?.error) {
          console.error("Profile update error:", result.error);
          toast.error("Error", {
            description: result.error,
          });
        } else if (result?.success) {
          toast.success("Success", {
            description: "Profile updated successfully",
          });
        } else {
          console.error("Unexpected result:", result);
          toast.error("Error", {
            description: "Unexpected response from server",
          });
        }
      } catch (error) {
        console.error("Profile update exception:", error);
        toast.error("Error", {
          description: error instanceof Error ? error.message : "Unknown error",
        });
      }
    });
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);

    try {
      const result = await uploadAvatar(file, userId);

      if (!result.success || !result.path) {
        toast.error("Upload failed", {
          description: result.error || "Unknown error",
        });
        return;
      }

      // Update avatar_path in DB
      const updateResult = await updateAvatarPath(result.path);

      if (updateResult?.error) {
        toast.error("Error", {
          description: updateResult.error,
        });
        return;
      }

      // Refresh page to get new signed URL
      window.location.reload();
    } catch (error) {
      toast.error("Upload failed", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const fullName = watch("full_name");
  const initials = fullName
    ? fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "??";

  return (
    <>
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="relative">
              <Avatar className="h-24 w-24">
                <AvatarImage src={currentAvatarUrl || undefined} alt="Profile" />
                <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
              </Avatar>
              <Button
                size="sm"
                variant="outline"
                className="absolute bottom-0 right-0 rounded-full h-8 w-8 p-0"
                onClick={handleAvatarClick}
                disabled={isUploadingAvatar}
                type="button"
              >
                {isUploadingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>

            <div className="flex-1">
              <h2 className="mb-2">{fullName || "No name set"}</h2>
              <div className="space-y-1 text-muted-foreground">
                <p>{profile.email || "No email"}</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {profile.program && <Badge>{profile.program}</Badge>}
                  {profile.degree && <Badge variant="outline">{profile.degree}</Badge>}
                  {profile.year && <Badge variant="outline">{profile.year}</Badge>}
                  {userRoles.map((role) => (
                    <Badge 
                      key={role} 
                      variant="secondary"
                      className="capitalize"
                    >
                      {role}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Tabs defaultValue="personal" className="space-y-4">
          <TabsList>
            <TabsTrigger value="personal">Personal Information</TabsTrigger>
            <TabsTrigger value="academic">Academic</TabsTrigger>
            <TabsTrigger value="contact">Contact & Address</TabsTrigger>
            <TabsTrigger value="banking">Banking</TabsTrigger>
            <TabsTrigger value="consents">Consents</TabsTrigger>
          </TabsList>

          <TabsContent value="personal">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name *</Label>
                  <Input
                    id="full_name"
                    {...register("full_name")}
                    disabled={isPending}
                  />
                  {errors.full_name && (
                    <p className="text-sm text-destructive">
                      {errors.full_name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="birth_date">Date of Birth</Label>
                  <Input
                    id="birth_date"
                    type="date"
                    {...register("birth_date")}
                    disabled={isPending}
                  />
                  {errors.birth_date && (
                    <p className="text-sm text-destructive">
                      {errors.birth_date.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    {...register("phone")}
                    disabled={isPending}
                  />
                  {errors.phone && (
                    <p className="text-sm text-destructive">
                      {errors.phone.message}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="academic">
            <Card>
              <CardHeader>
                <CardTitle>Academic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="program">Program</Label>
                  <Input
                    id="program"
                    {...register("program")}
                    disabled={isPending}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="degree">Degree</Label>
                  <Input id="degree" {...register("degree")} disabled={isPending} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="year">Year</Label>
                  <Input id="year" {...register("year")} disabled={isPending} />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="contact">
            <Card>
              <CardHeader>
                <CardTitle>Contact & Address</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email">University Email</Label>
                  <Input
                    id="email"
                    type="email"
                    {...register("email")}
                    disabled={isPending}
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="personal_email">Personal Email</Label>
                  <Input
                    id="personal_email"
                    type="email"
                    {...register("personal_email")}
                    disabled={isPending}
                  />
                  {errors.personal_email && (
                    <p className="text-sm text-destructive">
                      {errors.personal_email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Permanent Address</h3>
                  <div className="space-y-2">
                    <Label htmlFor="address_permanent.street">Street</Label>
                    <Input
                      id="address_permanent.street"
                      {...register("address_permanent.street")}
                      disabled={isPending}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="address_permanent.city">City</Label>
                      <Input
                        id="address_permanent.city"
                        {...register("address_permanent.city")}
                        disabled={isPending}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address_permanent.postalCode">
                        Postal Code
                      </Label>
                      <Input
                        id="address_permanent.postalCode"
                        {...register("address_permanent.postalCode")}
                        disabled={isPending}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address_permanent.country">Country</Label>
                    <Input
                      id="address_permanent.country"
                      {...register("address_permanent.country")}
                      disabled={isPending}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Correspondence Address</h3>
                  <div className="space-y-2">
                    <Label htmlFor="address_correspondence.street">Street</Label>
                    <Input
                      id="address_correspondence.street"
                      {...register("address_correspondence.street")}
                      disabled={isPending}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="address_correspondence.city">City</Label>
                      <Input
                        id="address_correspondence.city"
                        {...register("address_correspondence.city")}
                        disabled={isPending}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address_correspondence.postalCode">
                        Postal Code
                      </Label>
                      <Input
                        id="address_correspondence.postalCode"
                        {...register("address_correspondence.postalCode")}
                        disabled={isPending}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address_correspondence.country">Country</Label>
                    <Input
                      id="address_correspondence.country"
                      {...register("address_correspondence.country")}
                      disabled={isPending}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="banking">
            <Card>
              <CardHeader>
                <CardTitle>Banking Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="iban">IBAN</Label>
                  <Input id="iban" {...register("iban")} disabled={isPending} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bank_name">Bank Name</Label>
                  <Input
                    id="bank_name"
                    {...register("bank_name")}
                    disabled={isPending}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="consents">
            <Card>
              <CardHeader>
                <CardTitle>Privacy & Consents</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Important</AlertTitle>
                  <AlertDescription>
                    Please review and update your consent preferences according to
                    your privacy choices.
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="consent-data">Data Processing</Label>
                      <p className="text-sm text-muted-foreground">
                        Allow processing of personal data for academic purposes
                      </p>
                    </div>
                    <Switch
                      id="consent-data"
                      checked={consents?.dataProcessing || false}
                      onCheckedChange={(checked) =>
                        setValue("consents.dataProcessing", checked)
                      }
                      disabled={isPending}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="consent-photo">Photo Publishing</Label>
                      <p className="text-sm text-muted-foreground">
                        Allow use of photos in university publications
                      </p>
                    </div>
                    <Switch
                      id="consent-photo"
                      checked={consents?.photoPublishing || false}
                      onCheckedChange={(checked) =>
                        setValue("consents.photoPublishing", checked)
                      }
                      disabled={isPending}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="consent-sharing">Third-Party Sharing</Label>
                      <p className="text-sm text-muted-foreground">
                        Allow sharing data with partner institutions
                      </p>
                    </div>
                    <Switch
                      id="consent-sharing"
                      checked={consents?.thirdPartySharing || false}
                      onCheckedChange={(checked) =>
                        setValue("consents.thirdPartySharing", checked)
                      }
                      disabled={isPending}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="consent-marketing">
                        Marketing Communication
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Receive news and updates about university events
                      </p>
                    </div>
                    <Switch
                      id="consent-marketing"
                      checked={consents?.marketingCommunication || false}
                      onCheckedChange={(checked) =>
                        setValue("consents.marketingCommunication", checked)
                      }
                      disabled={isPending}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="mt-6 flex justify-end">
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </form>
    </>
  );
}
