import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

// Check if AWS credentials are configured (use the same variables as the client below)
const isAWSConfigured = !!(
  process.env.AWS_ACCESS_KEY_ID &&
  process.env.AWS_SECRET_ACCESS_KEY &&
  process.env.AWS_S3_BUCKET_NAME &&
  process.env.AWS_REGION
);

// Initialize S3 client only if AWS is configured
const s3Client = isAWSConfigured
  ? new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    })
  : null;

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;
const BUCKET_REGION = process.env.AWS_REGION || "eu-north-1";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];
    const organizationName = formData.get("organizationName") as string;

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const uploadedFiles = [];

    for (const file of files) {
      // Validate file type
      const isValidFile =
        file.type.startsWith("image/") || file.type === "application/pdf";

      if (!isValidFile) {
        return NextResponse.json(
          {
            error: `Invalid file type: ${file.type}. Only images and PDFs are allowed.`,
          },
          { status: 400 }
        );
      }

      // Validate file size (4MB limit)
      const maxSize = 4 * 1024 * 1024; // 4MB
      if (file.size > maxSize) {
        return NextResponse.json(
          { error: `File ${file.name} exceeds 4MB limit` },
          { status: 400 }
        );
      }

      try {
        // Generate unique file name
        const fileExtension = file.name.split(".").pop();
        const sanitizedOrgName =
          organizationName?.replace(/[^a-zA-Z0-9]/g, "_") || "organization";
        const uniqueFileName = `${sanitizedOrgName}/${uuidv4()}.${fileExtension}`;

        // Convert file to buffer
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        let fileUrl: string;
        let fileKey: string;

        if (isAWSConfigured && s3Client && BUCKET_NAME) {
          // Upload to S3 if configured
          const s3Key = `brand-assets/${uniqueFileName}`;
          const command = new PutObjectCommand({
            Bucket: BUCKET_NAME!,
            Key: s3Key,
            Body: buffer,
            ContentType: file.type,
            ContentDisposition: `inline; filename="${file.name}"`,
            Metadata: {
              originalName: file.name,
              organizationName: sanitizedOrgName,
              uploadedAt: new Date().toISOString(),
            },
          });

          await s3Client.send(command);

          // Generate S3 URL
          fileUrl = `https://${BUCKET_NAME}.s3.${BUCKET_REGION}.amazonaws.com/${s3Key}`;
          fileKey = s3Key;
        } else {
          // Fallback to local storage
          const uploadDir = path.join(
            process.cwd(),
            "public",
            "uploads",
            "brand-assets",
            sanitizedOrgName
          );
          const fileName = `${uuidv4()}.${fileExtension}`;
          const filePath = path.join(uploadDir, fileName);

          // Create directory if it doesn't exist
          await mkdir(uploadDir, { recursive: true });

          // Write file to local storage
          await writeFile(filePath, buffer);

          // Generate local URL
          fileUrl = `/uploads/brand-assets/${sanitizedOrgName}/${fileName}`;
          fileKey = `brand-assets/${uniqueFileName}`;

          console.log("File saved locally (AWS not configured):", fileUrl);
        }

        uploadedFiles.push({
          originalName: file.name,
          s3Key: fileKey,
          s3Url: fileUrl,
          contentType: file.type,
          size: file.size,
        });
      } catch (uploadError) {
        console.error("Error uploading file:", uploadError);
        return NextResponse.json(
          { error: `Failed to upload ${file.name}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      files: uploadedFiles,
    });
  } catch (error) {
    console.error("Error in upload API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
