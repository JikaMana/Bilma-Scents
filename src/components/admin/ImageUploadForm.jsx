import axios from "axios";
import { Plus } from "lucide-react";
import { useState } from "react";
import { ClipLoader } from "react-spinners";
import { toast } from "sonner";

const ImageUploadForm = ({ image, setNewProduct }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

  const handleImageChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!cloudName || !uploadPreset) {
      toast.error(
        "Cloudinary is not configured. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET, then restart the dev server.",
      );
      e.target.value = "";
      return;
    }

    if (!selectedFile.type.startsWith("image/")) {
      toast.error("Choose an image file to upload.");
      e.target.value = "";
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("Image is too large. Choose an image under 10 MB.");
      e.target.value = "";
      return;
    }

    setFile(selectedFile);
    e.target.value = "";
    handleUpload(selectedFile);
  };

  const handleUpload = async (selectedFile) => {
    setUploading(true);
    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("upload_preset", uploadPreset);

    try {
      const res = await axios.post(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        formData,
        { timeout: 60000 },
      );

      setNewProduct((prev) => ({
        ...prev,
        imageUrl: res.data.secure_url,
      }));
      toast.success("Image uploaded successfully!");
    } catch (error) {
      console.error("Upload error:", error);
      const cloudinaryMessage = error.response?.data?.error?.message;
      const status = error.response?.status;
      const message =
        status === 401
          ? `Cloudinary unauthorized${cloudinaryMessage ? `: ${cloudinaryMessage}` : "."} Check that the cloud name is correct and the upload preset exists and is set to Unsigned.`
          : cloudinaryMessage
            ? `Cloudinary upload failed: ${cloudinaryMessage}`
            : error.code === "ECONNABORTED"
              ? "Image upload timed out. Check your connection and try again."
              : error.response
                ? `Cloudinary rejected the upload (HTTP ${status}). Check the cloud name and unsigned upload preset.`
                : "Could not reach Cloudinary. Check your internet connection and cloud name.";
      toast.error(message);
    } finally {
      setUploading(false);
      setFile(null);
    }
  };

  return (
    <div className="p-4 border rounded-md w-full md:w-md mx-4 ">
      <h2 className="text-xl font-semibold mb-4">Upload Image here</h2>

      <form
        className="relative "
        onSubmit={(e) => e.preventDefault()}>
        <label
          htmlFor="imageUpload"
          className="relative block cursor-pointer bg-[#f1e7dd] hover:bg-[#efd4b9] rounded-md text-center">
          <input
            type="file"
            id="imageUpload"
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={file && true}
            required
            onChange={handleImageChange}
            className="mb-4 hidden"
          />

          {image ? (
            <img
              src={image}
              alt="Uploaded Preview"
              className="w-full max-h-64 object-cover rounded-md"
            />
          ) : uploading ? (
            <ClipLoader
              color="#9c6a24"
              loading={uploading}
              size={75}
              aria-label="Loading Spinner"
              data-testid="loader"
            />
          ) : (
            <Plus
              color="#e3bc9a"
              className="w-30 h-30 mx-auto"
            />
          )}
        </label>
      </form>
    </div>
  );
};

export default ImageUploadForm;
