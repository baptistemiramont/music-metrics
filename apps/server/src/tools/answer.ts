import { Instant } from "@music-metrics/contract";
import { Response } from "express";
import { Types } from "mongoose";

// What the server may hold where JSON carries this answer: a date where the
// client reads an instant, an id of the database where it reads a string.
export type Sendable<Answer> = unknown extends Answer
  ? Answer
  : Answer extends string
    ? string extends Answer
      ? string | Types.ObjectId
      : Answer extends Instant
        ? Answer | Date
        : Answer
    : Answer extends object
      ? { [Key in keyof Answer]: Sendable<Answer[Key]> }
      : Answer;

type IsAny<T> = 0 extends 1 & T ? true : false;
type KeysOf<T> = T extends object ? keyof T : never;
// The fields a type names, which an index signature beside them hides
type NamedKeysOf<T> = keyof {
  [
    Key in keyof T as string extends Key
      ? never
      : number extends Key
        ? never
        : Key
  ]: T[Key];
};
type At<T, Key> = T extends object
  ? Key extends keyof T
    ? T[Key]
    : never
  : never;

// Whether an any stands in what is sent for something the answer tells: it
// would pass for whatever the answer asks. The fields beside the answer are
// not looked at, the methods of a Mongoose document among them.
type HasAny<Body, Answer> = unknown extends Answer
  ? false
  : IsAny<Body> extends true
    ? true
    : Body extends string | number | boolean | null | undefined
      ? false
      : Body extends Date | Types.ObjectId
        ? false
        : Body extends readonly (infer Item)[]
          ? HasAny<Item, At<Answer, number>>
          : | AnyAmong<Body, Answer, keyof Body & KeysOf<Answer>>
            | AnyAmong<Body, Answer, NamedKeysOf<Body> & KeysOf<Answer>>;

type AnyAmong<Body, Answer, Keys extends PropertyKey> = {
  [Key in Keys]: HasAny<At<Body, Key>, At<Answer, Key>>;
}[Keys];

// What the type of an answer that holds an any is replaced with, for the
// typecheck to name the reason
interface AnyInAnswer {
  error: "Type the query behind this answer: an any passes for any answer";
}

// A bare any would pass for the named error too, only never refuses it.
export type Checked<Body, Answer> =
  IsAny<Body> extends true
    ? never
    : true extends HasAny<Body, Answer>
      ? AnyInAnswer
      : Body;

// Sends an answer of the contract, which the typecheck holds it to. In two
// calls, for the answer to be told and the body inferred.
export const answer =
  <Answer = never>(res: Response) =>
  <Body extends Sendable<Answer>>(body: Checked<Body, Answer>) => {
    res.status(200).send(body);
  };
