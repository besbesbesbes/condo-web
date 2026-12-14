import axios from "axios";

const baseUrl = import.meta.env.VITE_API_BASE_URL;

export const getCarApi = async (token) =>
  await axios.get(`${baseUrl}/car/get-car`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const addCarApi = async (token, body) =>
  await axios.post(`${baseUrl}/car/add-car`, body, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const editCarApi = async (token, body) =>
  await axios.post(`${baseUrl}/car/edit-car`, body, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const deleteCarApi = async (token, body) =>
  await axios.post(`${baseUrl}/car/delete-car`, body, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

export const getFuelRecordApi = async (token, body) =>
  await axios.post(`${baseUrl}/car/get-fuel-record`, body, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
