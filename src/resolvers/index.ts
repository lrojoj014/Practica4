import { getAlumnosCollection, getAsignaturasCollection } from "../config/database";
import { ObjectId } from "mongodb";
import type { AlumnoT, AlumnoPatchT, AsignaturaT, AsignaturaPatchT } from "../models/types";

const checkAsignaturasExisten = async (asignaturas: ObjectId[]) => {
    const collection = getAsignaturasCollection();
    const asignaturasQueExisten = await collection.find({_id: { $in: asignaturas }}).toArray();

    if (asignaturasQueExisten.length !== asignaturas.length) {
        throw new Error("Algunas asignaturas no existen");
    }
}

const checkAlumnosExisten = async (alumnos: ObjectId[]) => {
    const collection = getAlumnosCollection();
    const alumnosQueExisten = await collection.find({_id: { $in: alumnos }}).toArray();

    if (alumnosQueExisten.length !== alumnos.length) {
        throw new Error("Algunos alumnos no existen");
    }
}

export const resolvers = {
    Query: {
        alumnos: async () => {
            const collection = getAlumnosCollection();
            return await collection.find().toArray();
        },

        alumno: async (_: unknown, args:{id:string}) => {
            const id = new ObjectId(args.id);
            const collection = getAlumnosCollection();
            return await collection.findOne({_id:id});
        },

        alumnosPorEdad: async (_: unknown, args:{edad:number}) => {
            const { edad } = args;
            const collection = getAlumnosCollection();
            return await collection.find({edad}).toArray();
        },

        asignaturas: async () => {
            const collection = getAsignaturasCollection();
            return await collection.find().toArray();
        },

        asignatura: async (_: unknown, args:{id:string}) => {
            const id = new ObjectId(args.id);
            const collection = getAsignaturasCollection();
            return await collection.findOne({_id:id});
        },

        asignaturasPorCurso: async (_: unknown, args:{curso:number}) => {
            const { curso } = args;
            const collection = getAsignaturasCollection();
            return await collection.find({curso}).toArray();
        },

        alumnosPorAsignatura: async (_: unknown, args:{asignaturaId:string}) => {
            const id = new ObjectId(args.asignaturaId);
            const collection = getAlumnosCollection();
            return await collection.find({asignaturas:id}).toArray();
        },

        asignaturasPorAlumno: async (_: unknown, args:{alumnoId:string}) => {
            const id = new ObjectId(args.alumnoId);
            const collection = getAsignaturasCollection();
            return await collection.find({alumnos:id}).toArray();
        }
    },

    Mutation: {
        crearAlumno: async (_: unknown, args:{input:AlumnoT}) => {
            const collection = getAlumnosCollection();
            const nuevoAlumno: AlumnoT = {
                ...args.input,
                asignaturas: args.input.asignaturas
                    ? args.input.asignaturas.map(id => new ObjectId(id as string))
                    : []
            }

            await checkAsignaturasExisten(nuevoAlumno.asignaturas as ObjectId[]);

            const insertado = await collection.insertOne(nuevoAlumno);
            const nuevoAlumnoConId = await collection.findOne({
                _id: insertado.insertedId
            });

            return nuevoAlumnoConId;
        },

        actualizarAlumno: async (_: unknown, args:{id:string,input:AlumnoPatchT}) => {
            const collection = getAlumnosCollection();
            const id = new ObjectId(args.id);

            if (args.input.asignaturas === null) {
                args.input.asignaturas = [];
            }

            if (args.input.asignaturas) {
                await checkAsignaturasExisten(
                    args.input.asignaturas.map(id => new ObjectId(id as string))
                );
            }

            return await collection.findOneAndUpdate(
                {_id:id},
                {$set: args.input.asignaturas ? {
                    ...args.input,
                    asignaturas: args.input.asignaturas.map(id => new ObjectId(id as string))
                } : args.input},
                {returnDocument:"after"}
            );
        },

        eliminarAlumno: (_: unknown, args:{id:string}) => {
            const collection = getAlumnosCollection();
            const id = new ObjectId(args.id);
            return collection.findOneAndDelete({_id:id});
        },

        crearAsignatura: async (_: unknown, args:{input:AsignaturaT}) => {
            const collection = getAsignaturasCollection();
            const nuevaAsignatura: AsignaturaT = {
                ...args.input,
                alumnos: args.input.alumnos
                    ? args.input.alumnos.map(id => new ObjectId(id as string))
                    : []
            }

            await checkAlumnosExisten(nuevaAsignatura.alumnos as ObjectId[]);

            const insertada = await collection.insertOne(nuevaAsignatura);
            const nuevaAsignaturaConId = await collection.findOne({
                _id: insertada.insertedId
            });

            return nuevaAsignaturaConId;
        },

        actualizarAsignatura: async (_: unknown, args:{id:string,input:AsignaturaPatchT}) => {
            const collection = getAsignaturasCollection();
            const id = new ObjectId(args.id);

            if (args.input.alumnos === null) {
                args.input.alumnos = [];
            }

            if (args.input.alumnos) {
                await checkAlumnosExisten(
                    args.input.alumnos.map(id => new ObjectId(id as string))
                );
            }

            return await collection.findOneAndUpdate(
                {_id:id},
                {$set: args.input.alumnos ? {
                    ...args.input,
                    alumnos: args.input.alumnos.map(id => new ObjectId(id as string))
                } : args.input},
                {returnDocument:"after"}
            );
        },

        eliminarAsignatura: (_: unknown, args:{id:string}) => {
            const collection = getAsignaturasCollection();
            const id = new ObjectId(args.id);
            return collection.findOneAndDelete({_id:id});
        },

        matricularAlumno: async (_: unknown, args:{alumnoId:string,asignaturaId:string}) => {
            const alumnosCollection = getAlumnosCollection();
            const asignaturasCollection = getAsignaturasCollection();
            const alumnoId = new ObjectId(args.alumnoId);
            const asignaturaId = new ObjectId(args.asignaturaId);
            const alumno = await alumnosCollection.findOne({_id:alumnoId});
            const asignatura = await asignaturasCollection.findOne({_id:asignaturaId});

            if (!alumno) {
                throw new Error("El alumno no existe");
            }

            if (!asignatura) {
                throw new Error("La asignatura no existe");
            }

            if (alumno.asignaturas.find(id => String(id) === String(asignaturaId))) {
                throw new Error("El alumno ya está matriculado");
            }

            if (!asignatura.alumnos.find(id => String(id) === String(alumnoId))) {
                await asignaturasCollection.findOneAndUpdate(
                    {_id:asignaturaId},
                    {$set:{
                        alumnos: [...asignatura.alumnos as ObjectId[], alumnoId]
                    }},
                    {returnDocument:"after"}
                );
            }

            return await alumnosCollection.findOneAndUpdate(
                {_id:alumnoId},
                {$set:{
                    asignaturas: [...alumno.asignaturas as ObjectId[], asignaturaId]
                }},
                {returnDocument:"after"}
            );
        },

        desmatricularAlumno: async (_: unknown, args:{alumnoId:string,asignaturaId:string}) => {
            const alumnosCollection = getAlumnosCollection();
            const asignaturasCollection = getAsignaturasCollection();
            const alumnoId = new ObjectId(args.alumnoId);
            const asignaturaId = new ObjectId(args.asignaturaId);
            const alumno = await alumnosCollection.findOne({_id:alumnoId});
            const asignatura = await asignaturasCollection.findOne({_id:asignaturaId});

            if (!alumno) {
                throw new Error("El alumno no existe");
            }

            if (!asignatura) {
                throw new Error("La asignatura no existe");
            }

            if (!alumno.asignaturas.find(id => String(id) === String(asignaturaId))) {
                throw new Error("El alumno no está matriculado");
            }

            await asignaturasCollection.findOneAndUpdate(
                {_id:asignaturaId},
                {$set:{
                    alumnos: (asignatura.alumnos as ObjectId[]).filter(
                        id => String(id) !== String(alumnoId)
                    )
                }},
                {returnDocument:"after"}
            );

            return await alumnosCollection.findOneAndUpdate(
                {_id:alumnoId},
                {$set:{
                    asignaturas: (alumno.asignaturas as ObjectId[]).filter(id => String(id) !== String(asignaturaId))
                }},
                {returnDocument:"after"}
            );
        }
    },

    AlumnoT: {
        asignaturas: async (parent: AlumnoT) => {
            const collection = getAsignaturasCollection();
            const asignaturas = await collection.find({_id: {$in: parent.asignaturas as ObjectId[]}}).toArray();

            return asignaturas;
        }
    },

    AsignaturaT: {
        alumnos: async (parent: AsignaturaT) => {
            const collection = getAlumnosCollection();
            const alumnos = await collection.find({_id: {$in: parent.alumnos as ObjectId[]}}).toArray();

            return alumnos;
        }
    }
};