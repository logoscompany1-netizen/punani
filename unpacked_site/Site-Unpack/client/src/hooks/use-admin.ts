import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

export function useAdmin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Tokens
  const tokensQuery = useQuery({
    queryKey: [api.admin.listTokens.path],
    queryFn: async () => {
      const res = await fetch(api.admin.listTokens.path);
      if (!res.ok) throw new Error("Failed to fetch tokens");
      return api.admin.listTokens.responses[200].parse(await res.json());
    },
  });

  const addTokenMutation = useMutation({
    mutationFn: async (data: z.infer<typeof api.admin.addToken.input>) => {
      const res = await fetch(api.admin.addToken.path, {
        method: api.admin.addToken.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to add token");
      return api.admin.addToken.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.listTokens.path] });
      toast({ title: "Token Added", description: "The discord token has been saved securely." });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  // Keys
  const keysQuery = useQuery({
    queryKey: [api.admin.listKeys.path],
    queryFn: async () => {
      const res = await fetch(api.admin.listKeys.path);
      if (!res.ok) throw new Error("Failed to fetch keys");
      return api.admin.listKeys.responses[200].parse(await res.json());
    },
  });

  const generateKeyMutation = useMutation({
    mutationFn: async (data: z.infer<typeof api.admin.generateKey.input>) => {
      const res = await fetch(api.admin.generateKey.path, {
        method: api.admin.generateKey.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to generate key");
      return api.admin.generateKey.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.listKeys.path] });
      toast({ title: "Key Generated", description: "Access key ready for distribution." });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  return {
    tokens: tokensQuery.data,
    isLoadingTokens: tokensQuery.isLoading,
    addToken: addTokenMutation,
    keys: keysQuery.data,
    isLoadingKeys: keysQuery.isLoading,
    generateKey: generateKeyMutation,
  };
}

export function useUpdateKeyConfig() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/keys/${data.id}/config`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Failed to update key");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.listKeys.path] });
      toast({ title: "Updated", description: "Key config updated successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update key",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
