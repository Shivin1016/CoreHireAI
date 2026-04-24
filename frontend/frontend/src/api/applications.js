import api from './base';

export const applicationsApi = {
  // Apply for a job
  applyForJob: async (jobId, formData) => {
    // formData should contain the resume file and other text fields if needed
    const response = await api.post(`/applications/jobs/${jobId}/apply`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Get applications for a specific job (Employer view)
  getJobApplications: async (jobId) => {
    const response = await api.get(`/applications/jobs/${jobId}`);
    return response.data;
  },

  // Get my applications (Applicant view)
  getMyApplications: async () => {
    const response = await api.get('/applications/me');
    return response.data;
  },

  // Get all applications (Admin view)
  getAllApplications: async (skip = 0, limit = 100) => {
    const response = await api.get(`/applications/all?skip=${skip}&limit=${limit}`);
    return response.data;
  },

  // Update application (Admin view)
  updateApplication: async (id, data) => {
    const response = await api.patch(`/applications/${id}`, data);
    return response.data;
  }
};
