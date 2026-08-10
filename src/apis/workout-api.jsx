import axios from "axios";

const baseUrl = import.meta.env.VITE_API_BASE_URL;

export const getWorkout = async (token, body) =>
  await axios.post(`${baseUrl}/workout/get-workout`, body, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
