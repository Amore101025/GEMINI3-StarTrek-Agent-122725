import { FileAttachment } from '../types';

export const readFileAsBase64 = (file: File): Promise<FileAttachment> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove Data URL prefix to get raw base64 for Gemini if needed, 
      // but usually we keep the prefix for Preview, and strip it for API.
      // let's store the full data url for preview and strip later.
      const base64Data = result.split(',')[1];
      
      resolve({
        name: file.name,
        type: file.type,
        data: base64Data
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const readFileAsText = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsText(file);
  });
};