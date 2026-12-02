# Admin product image uploads

The admin uploader sends images directly to Cloudinary using an unsigned upload preset. It needs these frontend environment variables:

```dotenv
VITE_CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_unsigned_upload_preset_name
```

## Configure Cloudinary

1. In Cloudinary Console, copy the **Cloud name** from the account dashboard.
2. Open **Settings → Upload → Upload presets** and create or select a preset.
3. Set the preset's signing mode to **Unsigned**. Copy its exact preset name, including letter case.
4. Restrict allowed formats to JPEG, PNG, WebP, and AVIF, set a sensible file-size limit, and use a dedicated folder such as `bilma-products`.

Unsigned preset names are public browser configuration, not secrets. Apply Cloudinary's format, size, and folder restrictions; anyone who obtains the preset name can attempt unsigned uploads.

## Local development

Create a git-ignored `.env.local` in the project root and add the two variables above. Restart the Vite or Vercel development server after changing env files. Without the Cloudinary account values, uploads cannot work locally; the uploader now reports this directly.

## Troubleshooting HTTP 401

A `401 Unauthorized` means Cloudinary received the upload request but rejected its authorization/configuration. In Cloudinary Console, confirm that the cloud name exactly matches the account's Cloud name and that the preset name exactly matches an existing preset under **Settings → Upload → Upload presets**. The preset's signing mode must be **Unsigned**. Save the preset, confirm the two `VITE_CLOUDINARY_*` variables in the root `.env.local`, stop and restart `npm run dev`, and open the URL printed by that command. Vite reads `VITE_` variables at startup, and an older Vercel/Vite process can keep serving stale values. The uploader's toast includes Cloudinary's own error text when available.

## Vercel deployment

Add both variables in the Vercel project's Environment Variables for Preview and Production, then redeploy each environment. Use the same cloud name and preset name created in Cloudinary. Do not include an `https://` prefix or the full Cloudinary URL in the cloud name.
