import axios from "../config/AxiosConfig";

const normalizeUploadItem = (item) => {
  if (!item) return null;
  const objectKey = item.objectKey || item.filePath || item.url || "";
  const url = item.url || item.filePath || objectKey;
  return {
    ...item,
    objectKey,
    url,
    filePath: objectKey || url,
  };
};

const uploadFile = async (file, category = "accommodations") => {
  const actualFile = file?.originFileObj instanceof Blob ? file.originFileObj : file;
  if (!(actualFile instanceof Blob)) {
    throw new Error("Vui lòng chọn tệp hợp lệ để tải lên.");
  }

  const formData = new FormData();
  formData.append("file", actualFile);

  const response = await axios.post(`/files/upload?category=${encodeURIComponent(category)}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  const payload = response?.data || response;
  const normalized = normalizeUploadItem(payload);
  return {
    ...response,
    data: normalized,
    objectKey: normalized?.objectKey,
    url: normalized?.url,
    filePath: normalized?.filePath,
  };
};

const uploadFileMultiple = async (files, category = "accommodations") => {
  const formData = new FormData();
  for (let i = 0; i < files.length; i++) {
    formData.append("files", files[i]);
  }

  const response = await axios.post(
    `/files/upload/multiple?category=${encodeURIComponent(category)}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  const rawList = Array.isArray(response?.data)
    ? response.data
    : Array.isArray(response)
      ? response
      : [];
  return rawList.map(normalizeUploadItem);
};

export { uploadFile, uploadFileMultiple };
