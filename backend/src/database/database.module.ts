import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Attendance } from "../attendance/entities/attendance.entity";
import { AcademicActivity } from "../academic-activity/entities/academic-activity.entity";
import { Alert } from "../alerts/entities/alert.entity";
import { Fee } from "../fees/entities/fee.entity";
import { Exam } from "../exams/entities/exam.entity";
import { Payment } from "../payments/entities/payment.entity";
import { Result } from "../results/entities/result.entity";
import { Student } from "../students/entities/student.entity";
import { Teacher } from "../teachers/entities/teacher.entity";
import { User } from "../users/entities/user.entity";
import { Salary } from "../salaries/entities/salary.entity";
import { SeedService } from "./seed.service";

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const rawDbUrl =
          config.get<string>("DATABASE_URL") ||
          config.get<string>("POSTGRES_URL") ||
          config.get<string>("SUPABASE_DATABASE_URL") ||
          "";

        const dbUrl = rawDbUrl.trim();

        const isSsl =
          dbUrl.includes("sslmode=require") ||
          dbUrl.includes("supabase.co") ||
          dbUrl.includes("supabase.com") ||
          dbUrl.includes("pooler.supabase.com") ||
          dbUrl.includes("neon.tech") ||
          config.get<string>("DATABASE_SSL") === "true" ||
          process.env.NODE_ENV === "production";

        // Strip query params handled natively by pg to avoid handshake errors
        let cleanUrl = dbUrl
          .replace(/([?&])channel_binding=[^&]+(&|$)/g, "$1")
          .replace(/([?&])sslmode=[^&]+(&|$)/g, "$1");
        cleanUrl = cleanUrl.replace(/\?&/, "?").replace(/[?&]$/, "");

        return {
          type: "postgres",
          url: cleanUrl || undefined,
          ssl: isSsl ? { rejectUnauthorized: false } : false,
          extra: isSsl
            ? {
                ssl: { rejectUnauthorized: false },
                connectionTimeoutMillis: 10000,
              }
            : undefined,
          entities: [
            User,
            Student,
            Teacher,
            Attendance,
            Fee,
            Alert,
            AcademicActivity,
            Payment,
            Exam,
            Result,
            Salary,
          ],
          synchronize: true,
        };
      },
    }),
    TypeOrmModule.forFeature([
      User,
      Student,
      Teacher,
      Attendance,
      Fee,
      Alert,
      AcademicActivity,
      Payment,
      Exam,
      Result,
      Salary,
    ]),
  ],
  providers: [SeedService],
})
export class DatabaseModule {}
