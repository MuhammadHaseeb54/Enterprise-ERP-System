import {
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname, join } from "path";
import { mkdirSync } from "fs";
import { tmpdir } from "os";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";

const uploadDir = process.env.VERCEL
  ? join(tmpdir(), "uploads")
  : join(process.cwd(), "uploads");

const storage = diskStorage({
  destination: (_req, _file, cb) => {
    try {
      mkdirSync(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (err) {
      cb(err as Error, uploadDir);
    }
  },
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${extname(file.originalname)}`);
  },
});

const fileFilter = (_req: any, file: Express.Multer.File, cb: Function) => {
  if (!file.mimetype.startsWith("image/")) {
    return cb(new BadRequestException("Only image files are allowed"), false);
  }
  cb(null, true);
};

@Controller("upload")
@UseGuards(JwtGuard, RoleGuard)
@Roles("admin", "teacher")
export class UploadController {
  @Post("image")
  @UseInterceptors(
    FileInterceptor("file", {
      storage,
      fileFilter,
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException("No file provided");
    }
    const url = `/uploads/${file.filename}`;
    return { url, filename: file.filename, originalName: file.originalname };
  }
}
