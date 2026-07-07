import { collections, toObjectId } from "../db.js";

export async function createUser({ email, passwordHash, name, role }) {
  const { users } = await collections();
  const now = new Date();
  const result = await users.insertOne({
    email,
    passwordHash,
    name,
    role,
    createdAt: now,
    updatedAt: now,
  });

  return users.findOne({ _id: result.insertedId });
}

export async function findUserByEmail(email) {
  const { users } = await collections();

  return users.findOne({ email });
}

export async function findUserById(id) {
  const userId = toObjectId(id);

  if (!userId) {
    return null;
  }

  const { users } = await collections();

  return users.findOne({ _id: userId });
}
