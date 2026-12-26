import { Column, Entity, PrimaryColumn } from "typeorm";

/** Recent sign-in attempts for an email, whether or not an account exists. Erased on success. */
@Entity("sign_in_attempts")
export class SignInAttempts {
  @PrimaryColumn({ type: "varchar" })
  email!: string;

  @Column({ type: "int" })
  count!: number;

  @Column({ type: "timestamptz" })
  expiresAt!: Date;
}
