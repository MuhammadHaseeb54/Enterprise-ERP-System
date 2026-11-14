import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ServeStaticModule } from "@nestjs/serve-static";
import { join } from "path";
import { AttendanceModule } from "./attendance/attendance.module";
import { AcademicActivityModule } from "./academic-activity/academic-activity.module";
import { AlertsModule } from "./alerts/alerts.module";
import { AuthModule } from "./auth/auth.module";
import { DatabaseModule } from "./database/database.module";
import { EmailModule } from "./email/email.module";
import { ExamsModule } from "./exams/exams.module";
import { FeesModule } from "./fees/fees.module";
import { FeeSummaryModule } from "./fee-summary/fee-summary.module";
import { PaymentsModule } from "./payments/payments.module";
import { ReportsModule } from "./reports/reports.module";
import { ResultsModule } from "./results/results.module";
import { StudentsModule } from "./students/students.module";
import { TeachersModule } from "./teachers/teachers.module";
import { UsersModule } from "./users/users.module";
import { UploadModule } from "./upload/upload.module";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { SalariesModule } from './salaries/salaries.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.local", ".env"],
    }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), "uploads"),
      serveRoot: "/uploads",
    }),
    DatabaseModule,
    EmailModule,
    AuthModule,
    UsersModule,
    StudentsModule,
    TeachersModule,
    AttendanceModule,
    FeesModule,
    AlertsModule,
    AcademicActivityModule,
    ExamsModule,
    ResultsModule,
    PaymentsModule,
    FeeSummaryModule,
    ReportsModule,
    UploadModule,
    SalariesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
