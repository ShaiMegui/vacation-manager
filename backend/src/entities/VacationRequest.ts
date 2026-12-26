import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "./User";

/** PostgreSQL sorts an enum in declaration order, so sorting by status puts pending requests first. */
export enum RequestStatus {
  Pending = "PENDING",
  Approved = "APPROVED",
  Rejected = "REJECTED",
  Cancelled = "CANCELLED",
}

@Entity("vacation_requests")
@Check("CHK_vacation_dates_ordered", '"endDate" >= "startDate"')
@Index(["userId", "startDate"])
@Index(["status", "startDate"])
export class VacationRequest {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  userId!: string;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "userId" })
  user!: User;

  /** Date only, as "YYYY-MM-DD". */
  @Column({ type: "date" })
  startDate!: string;

  /** Date only, as "YYYY-MM-DD". Included in the vacation. */
  @Column({ type: "date" })
  endDate!: string;

  @Column({ type: "text", nullable: true })
  reason!: string | null;

  @Column({
    type: "enum",
    enum: RequestStatus,
    enumName: "request_status",
    default: RequestStatus.Pending,
  })
  status!: RequestStatus;

  @Column({ type: "text", nullable: true })
  decisionComment!: string | null;

  @Column({ type: "uuid", nullable: true })
  decidedById!: string | null;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "decidedById" })
  decidedBy!: User | null;

  @Column({ type: "timestamptz", nullable: true })
  decidedAt!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
