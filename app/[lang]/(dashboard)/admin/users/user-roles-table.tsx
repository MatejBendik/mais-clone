"use client";

/**
 * User Roles Table Component (Client-side for interactive actions)
 */

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { grantRole, revokeRole } from "./actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, X } from "lucide-react";

interface User {
  id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
}

interface UserRole {
  user_id: string;
  role_id: string;
}

interface Role {
  id: string;
}

interface UserRolesTableProps {
  users: User[];
  userRoles: UserRole[];
  availableRoles: Role[];
}

export function UserRolesTable({
  users,
  userRoles,
  availableRoles,
}: UserRolesTableProps) {
  const [isPending, startTransition] = useTransition();
  const [selectedRole, setSelectedRole] = useState<Record<string, string>>({});

  const getUserRoles = (userId: string) => {
    return userRoles.filter((ur) => ur.user_id === userId).map((ur) => ur.role_id);
  };

  const handleGrantRole = (userId: string) => {
    const roleId = selectedRole[userId];
    if (!roleId) {
      toast.error("Please select a role");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("userId", userId);
      formData.append("roleId", roleId);

      const result = await grantRole(formData);

      if (result.error) {
        toast.error("Error", {
          description: result.error,
        });
      } else if (result.success) {
        toast.success("Success", {
          description: "Role granted successfully",
        });
        setSelectedRole({ ...selectedRole, [userId]: "" });
      }
    });
  };

  const handleRevokeRole = (userId: string, roleId: string) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append("userId", userId);
      formData.append("roleId", roleId);

      const result = await revokeRole(formData);

      if (result.error) {
        toast.error("Error", {
          description: result.error,
        });
      } else if (result.success) {
        toast.success("Success", {
          description: "Role revoked successfully",
        });
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Users & Roles</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Roles</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const roles = getUserRoles(user.id);
              return (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    {user.email || "N/A"}
                  </TableCell>
                  <TableCell>{user.full_name || "—"}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {roles.length === 0 && (
                        <span className="text-sm text-muted-foreground">
                          No roles
                        </span>
                      )}
                      {roles.map((roleId) => (
                        <Badge key={roleId} variant="secondary" className="gap-1">
                          {roleId}
                          <button
                            onClick={() => handleRevokeRole(user.id, roleId)}
                            disabled={isPending}
                            className="ml-1 hover:text-destructive"
                            title="Remove role"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Select
                        value={selectedRole[user.id] || ""}
                        onValueChange={(value) =>
                          setSelectedRole({ ...selectedRole, [user.id]: value })
                        }
                        disabled={isPending}
                      >
                        <SelectTrigger className="w-[140px]">
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableRoles.map((role) => (
                            <SelectItem key={role.id} value={role.id}>
                              {role.id}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        onClick={() => handleGrantRole(user.id)}
                        disabled={isPending || !selectedRole[user.id]}
                        size="sm"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Grant
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
