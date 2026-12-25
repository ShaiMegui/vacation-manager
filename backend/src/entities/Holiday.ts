import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity("holidays")
export class Holiday {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "date", unique: true })
  date!: string;

  @Column({ type: "varchar" })
  label!: string;
}
