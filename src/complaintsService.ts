import { type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  COMPLAINT_CATEGORIES,
  VALIDATION,
  type Complaint,
  type ComplaintCategory,
  type NewComplaintInput,
} from './types';

const COMPLAINTS_COLLECTION = 'complaints';

function isValidCategory(value: unknown): value is ComplaintCategory {
  return (
    typeof value === 'string' &&
    (COMPLAINT_CATEGORIES as readonly string[]).includes(value)
  );
}

export function subscribeToComplaints(
  onData: (complaints: Complaint[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const complaintsQuery = query(
    collection(db, COMPLAINTS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    complaintsQuery,
    (snapshot) => {
      const items: Complaint[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawCreatedAt = data.createdAt;
        let createdAt: Date | null = null;
        if (rawCreatedAt instanceof Timestamp) {
          createdAt = rawCreatedAt.toDate();
        } else if (
          rawCreatedAt &&
          typeof rawCreatedAt === 'object' &&
          'seconds' in rawCreatedAt &&
          typeof (rawCreatedAt as { seconds: unknown }).seconds === 'number'
        ) {
          createdAt = new Date(
            (rawCreatedAt as { seconds: number }).seconds * 1000
          );
        }

        return {
          id: docSnap.id,
          title: typeof data.title === 'string' ? data.title : 'Untitled complaint',
          body: typeof data.body === 'string' ? data.body : '',
          category: isValidCategory(data.category) ? data.category : 'General',
          authorName:
            typeof data.authorName === 'string' && data.authorName.trim()
              ? data.authorName
              : 'Anonymous',
          isAnonymous: Boolean(data.isAnonymous),
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
          createdAt,
        };
      });
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, COMPLAINTS_COLLECTION);
      } catch (structuredErr) {
        onError(
          structuredErr instanceof Error
            ? structuredErr.message
            : 'Unable to load complaints right now.'
        );
      }
    }
  );
}

export async function createComplaint(
  input: NewComplaintInput,
  user: User
): Promise<string> {
  const title = input.title.trim();
  const body = input.body.trim();
  const category = isValidCategory(input.category) ? input.category : 'General';
  const isAnonymous = Boolean(input.isAnonymous);
  const rawAuthor = isAnonymous
    ? 'Anonymous'
    : (input.authorName.trim() || user.displayName?.trim() || 'Community Member');
  const authorName = rawAuthor.slice(0, VALIDATION.AUTHOR_MAX);

  if (title.length < VALIDATION.TITLE_MIN || title.length > VALIDATION.TITLE_MAX) {
    throw new Error(
      `Title must be between ${VALIDATION.TITLE_MIN} and ${VALIDATION.TITLE_MAX} characters.`
    );
  }
  if (body.length < VALIDATION.BODY_MIN || body.length > VALIDATION.BODY_MAX) {
    throw new Error(
      `Complaint details must be between ${VALIDATION.BODY_MIN} and ${VALIDATION.BODY_MAX} characters.`
    );
  }

  try {
    const docRef = await addDoc(collection(db, COMPLAINTS_COLLECTION), {
      title,
      body,
      category,
      authorName,
      isAnonymous,
      ownerId: user.uid,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, COMPLAINTS_COLLECTION);
  }
}

export async function deleteComplaint(complaintId: string): Promise<void> {
  const path = `${COMPLAINTS_COLLECTION}/${complaintId}`;
  try {
    await deleteDoc(doc(db, COMPLAINTS_COLLECTION, complaintId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
