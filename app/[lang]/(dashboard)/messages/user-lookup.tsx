"use client";

import { useState, useEffect } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, Search } from "lucide-react";

interface User {
  id: string;
  full_name: string;
  email: string;
}

interface UserLookupProps {
  selectedUsers: string[];
  onUsersChange: (userIds: string[]) => void;
  label: string;
  placeholder?: string;
}

export function UserLookup({
  selectedUsers,
  onUsersChange,
  label,
  placeholder = "Search by name or email...",
}: UserLookupProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [selectedProfiles, setSelectedProfiles] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Fetch profiles for selected user IDs
  useEffect(() => {
    if (selectedUsers.length === 0) {
      setSelectedProfiles([]);
      return;
    }

    const fetchProfiles = async () => {
      const supabase = createBrowserClient();
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", selectedUsers);

      if (data) {
        setSelectedProfiles(data);
      }
    };

    fetchProfiles();
  }, [selectedUsers]);

  // Search users with debounce
  useEffect(() => {
    if (!searchTerm || searchTerm.length < 2) {
      setSearchResults([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsSearching(true);
      const supabase = createBrowserClient();

      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .or(
          `full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`
        )
        .limit(10);

      if (data) {
        // Filter out already selected users
        const filtered = data.filter(
          (user: User) => !selectedUsers.includes(user.id)
        );
        setSearchResults(filtered);
      }
      setIsSearching(false);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, selectedUsers]);

  const handleSelectUser = (user: User) => {
    onUsersChange([...selectedUsers, user.id]);
    setSearchTerm("");
    setSearchResults([]);
  };

  const handleRemoveUser = (userId: string) => {
    onUsersChange(selectedUsers.filter((id) => id !== userId));
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>

      {/* Selected users */}
      {selectedProfiles.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {selectedProfiles.map((user) => (
            <Badge key={user.id} variant="secondary" className="pr-1">
              <span className="mr-1">{user.full_name || user.email}</span>
              <Button
                size="sm"
                variant="ghost"
                className="h-4 w-4 p-0 hover:bg-transparent"
                onClick={() => handleRemoveUser(user.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          ))}
        </div>
      )}

      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={placeholder}
          className="pl-9"
        />
      </div>

      {/* Search results */}
      {searchResults.length > 0 && (
        <div className="border rounded-lg divide-y max-h-60 overflow-y-auto">
          {searchResults.map((user) => (
            <button
              key={user.id}
              type="button"
              className="w-full text-left p-3 hover:bg-accent transition-colors"
              onClick={() => handleSelectUser(user)}
            >
              <p className="font-medium">{user.full_name}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </button>
          ))}
        </div>
      )}

      {isSearching && searchTerm.length >= 2 && (
        <p className="text-sm text-muted-foreground">Searching...</p>
      )}

      {!isSearching &&
        searchTerm.length >= 2 &&
        searchResults.length === 0 && (
          <p className="text-sm text-muted-foreground">No users found</p>
        )}
    </div>
  );
}
