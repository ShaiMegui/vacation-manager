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
import { RequestStatus, VacationRequest } from "./VacationRequest";

/** The audit trail: the database refuses to delete a user or a request that appears in it. */
@Entity("request_status_history")
export class RequestStatusHistory {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column({ type: "uuid" })
  requestId!: string;

  @ManyToOne(() => VacationRequest, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "requestId" })
  request!: VacationRequest;

  /** Null for the first entry, when the request is created. */
  @Column({ type: "enum", enum: RequestStatus, enumName: "request_status", nullable: true })
  fromStatus!: RequestStatus | null;

  @Column({ type: "enum", enum: RequestStatus, enumName: "request_status" })
  toStatus!: RequestStatus;

  @Column({ type: "uuid" })
  actorId!: string;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "actorId" })
  actor!: User;

  @Column({ type: "text", nullable: true })
  comment!: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
