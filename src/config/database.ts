import { MongoClient, Collection } from "mongodb";
import { AlumnoT, AsignaturaT } from "../models/types";

const client = new MongoClient("mongodb+srv://lrojoj014_db_user:LrojojMoguito014@cluster0.vsvqs2l.mongodb.net/");

let alumnosCollection: Collection<AlumnoT>;
let asignaturasCollection: Collection<AsignaturaT>;

export const connectDB = async () => {
    await client.connect();

    const db = client.db("BaseDeDatos");

    alumnosCollection = db.collection<AlumnoT>("Alumnos");
    asignaturasCollection = db.collection<AsignaturaT>("Asignaturas");

    console.log("Conectado a Mongo");
};

export const getAlumnosCollection = () => {
    return alumnosCollection;
};

export const getAsignaturasCollection = () => {
    return asignaturasCollection;
};