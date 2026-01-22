import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../services/supabase';
import { Project } from '../types';

export const useProjects = (userId: string | undefined, enabled: boolean) => {
    const queryClient = useQueryClient();

    // Fetch Projects
    const { data: projects = [], isLoading, isFetching, error } = useQuery({
        queryKey: ['projects', userId],
        queryFn: async () => {
            if (!userId) return [];
            const { data, error } = await supabase
                .from('projects')
                .select('*')
                .order('updated_at', { ascending: false });

            if (error) throw error;

            return (data || []).map((p: any) => ({
                ...p,
                createdAt: p.created_at,
                updatedAt: p.updated_at,
                credentials: p.credentials || []
            })) as Project[];
        },
        enabled: !!userId && enabled,
    });

    // Delete Project Mutation
    const deleteMutation = useMutation({
        mutationFn: async (projectId: string) => {
            const { error } = await supabase
                .from('projects')
                .delete()
                .eq('id', projectId)
                .eq('user_id', userId);

            if (error) throw error;
        },
        onMutate: async (projectId) => {
            // Optimistic Update
            await queryClient.cancelQueries({ queryKey: ['projects', userId] });
            const previousProjects = queryClient.getQueryData(['projects', userId]);

            queryClient.setQueryData(['projects', userId], (old: Project[] | undefined) =>
                old?.filter(p => p.id !== projectId)
            );

            return { previousProjects };
        },
        onError: (err, projectId, context) => {
            queryClient.setQueryData(['projects', userId], context?.previousProjects);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['projects', userId] });
        },
    });

    // Save Project Mutation (Upsert)
    const saveMutation = useMutation({
        mutationFn: async (payload: any) => {
            const { error } = await supabase.from('projects').upsert(payload, { onConflict: 'id' });
            if (error) throw error;
        },
        onMutate: async (newProject) => {
            await queryClient.cancelQueries({ queryKey: ['projects', userId] });
            const previousProjects = queryClient.getQueryData(['projects', userId]);

            queryClient.setQueryData(['projects', userId], (old: Project[] | undefined) => {
                const index = old?.findIndex(p => p.id === newProject.id);
                if (index !== undefined && index !== -1 && old) {
                    const updated = [...old];
                    updated[index] = { ...newProject, createdAt: newProject.created_at, updatedAt: newProject.updated_at };
                    return updated;
                }
                return [{ ...newProject, createdAt: newProject.created_at, updatedAt: newProject.updated_at }, ...(old || [])];
            });

            return { previousProjects };
        },
        onError: (err, newProject, context) => {
            queryClient.setQueryData(['projects', userId], context?.previousProjects);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['projects', userId] });
        },
    });

    return {
        projects,
        isLoading,
        isSyncing: isFetching,
        error,
        deleteProject: deleteMutation.mutateAsync,
        isDeleting: deleteMutation.isPending,
        saveProject: saveMutation.mutateAsync,
        isSaving: saveMutation.isPending,
    };
};
