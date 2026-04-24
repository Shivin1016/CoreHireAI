import apiClient from './base';

export const fetchJobs = async () => {
  const response = await apiClient.get('/jobs/');
  return response.data;
};

export const fetchJobById = async (id) => {
  const response = await apiClient.get(`/jobs/${id}`);
  return response.data;
};

export const createJob = async (jobData) => {
  const response = await apiClient.post('/jobs/', jobData);
  return response.data;
};

export const applyForJob = async (jobId, email, coverLetter, resumeFile) => {
  const formData = new FormData();
  formData.append('email', email);
  formData.append('cover_letter', coverLetter);
  formData.append('resume', resumeFile);

  const response = await apiClient.post(`/applications/jobs/${jobId}/apply`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};
