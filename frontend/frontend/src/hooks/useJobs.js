import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchJobs, fetchJobById, applyForJob, createJob } from '../api/jobs';

export const useJobs = () => {
  return useQuery({
    queryKey: ['jobs'],
    queryFn: fetchJobs,
  });
};

export const useJobDetail = (id) => {
  return useQuery({
    queryKey: ['jobs', id],
    queryFn: () => fetchJobById(id),
    enabled: !!id,
  });
};

export const useCreateJob = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });
};

export const useApplyForJob = () => {
  return useMutation({
    mutationFn: ({ jobId, email, coverLetter, resumeFile }) => applyForJob(jobId, email, coverLetter, resumeFile),
  });
};
