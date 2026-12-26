import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

export enum Role {
  Requester = "REQUESTER",
  Validator = "VALIDATOR",
}

// Every column states its type: the esbuild bundler behind cef-build does not emit the decorator
// metadata TypeORM would otherwise infer it from.
@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", unique: true })
  email!: string;

  /** Never loaded by default, so it cannot leak through a query on users. */
  @Column({ type: "varchar", select: false })
  passwordHash!: string;

  @Column({ type: "varchar" })
  firstName!: string;

  @Column({ type: "varchar" })
  lastName!: string;

  @Column({ type: "enum", enum: Role, enumName: "user_role" })
  role!: Role;

  @Column({ type: "int", default: 25 })
  annualAllowance!: number;

  /** Copied into the session cookie. Raising it ends every open session of the user. */
  @Column({ type: "int", default: 1 })
  sessionVersion!: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}

export const fullName = (user: User): string => `${user.firstName} ${user.lastName}`;
