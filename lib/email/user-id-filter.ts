import { ObjectId, type Document, type Filter } from 'mongodb';

export const createUserIdFilter = (userId: string): Filter<Document> => ({
    $or: [
        { id: userId },
        ...(ObjectId.isValid(userId) ? [{ _id: new ObjectId(userId) }] : []),
    ],
});