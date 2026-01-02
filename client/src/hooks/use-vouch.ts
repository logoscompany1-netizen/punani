import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

export function useVouch() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const jobsQuery = useQuery({
    queryKey: [api.vouch.listJobs.path],
    queryFn: async () => {
      const res = await fetch(api.vouch.listJobs.path);
      if (!res.ok) throw new Error("Failed to fetch jobs");
      return api.vouch.listJobs.responses[200].parse(await res.json());
    },
  });

  const startVouchMutation = useMutation({
    mutationFn: async (data: z.infer<typeof api.vouch.start.input>) => {
      const res = await fetch(api.vouch.start.path, {
        method: api.vouch.start.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      
      if (!res.ok) {
        if (res.status === 400 || res.status === 403) {
           const error = await res.json();
           throw new Error(error.message);
        }
        throw new Error("Failed to start vouch job");
      }
      return api.vouch.start.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.vouch.listJobs.path] });
      toast({ title: "Process Started", description: "The vouching process has begun in the background." });
    },
    onError: (error) => {
      toast({ title: "Operation Failed", description: error.message, variant: "destructive" });
    },
  });

  return {
    jobs: jobsQuery.data,
    isLoadingJobs: jobsQuery.isLoading,
    startVouch: startVouchMutation,
  };
}

export function useClearActivity() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/clear-activity", {
          method: "POST"
      });
      if (!res.ok) throw new Error("Failed to clear activity");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.vouch.listJobs.path] });
      toast({
        title: "Activity Cleared",
        description: "All recent operations have been cleared.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to clear activity",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useStartVouch() {
    const { startVouch, isPending } = useVouch();
    return { mutate: startVouch.mutate, isPending: startVouch.isPending };
}

export function useVouchJobs() {
    const { jobs, isLoadingJobs } = useVouch();
    return { data: jobs, isLoading: isLoadingJobs };
}
