import { objectTypes } from "./objects";
import { documentTypes, singletonTypes } from "./documents";
import { contentSection, pageAddition } from "./pageAddition";

export const schemaTypes = [...objectTypes, ...documentTypes, pageAddition, contentSection];
export { singletonTypes };
