import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "./User";
import { VacationRequest } from "./VacationRequest";

export enum NotificationType {
  RequestApproved = "REQUEST_APPROVED",
  RequestRejected = "REQUEST_REJECTED",
}

@Entity("notifications")
@Index(["userId", "createdAt"])
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  userId!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column({ type: "uuid" })
  requestId!: string;

  @ManyToOne(() => VacationRequest, { onDelete: "CASCADE" })
  @JoinColumn({ name: "requestId" })
  request!: VacationRequest;

  @Column({ type: "enum", enum: NotificationType, enumName: "notification_type" })
  type!: NotificationType;

  @Column({ type: "timestamptz", nullable: true })
  readAt!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
