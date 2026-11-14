import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EmailModule } from "../email/email.module";
import { User } from "../users/entities/user.entity";
import { Student } from "../students/entities/student.entity";
import { Teacher } from "../teachers/entities/teacher.entity";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtStrategy } from "./jwt.strategy";
import type { StringValue } from "ms";

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Student, Teacher]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const expiration = config.get<string>("JWT_EXPIRATION") || "1h";
        const expiresIn: number | StringValue = /^\d+$/.test(expiration)
          ? Number(expiration)
          : (expiration as StringValue);

        return {
          secret: config.get<string>("JWT_SECRET") || "fallback-secret",
          signOptions: { expiresIn },
        };
      },
    }),
    EmailModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
