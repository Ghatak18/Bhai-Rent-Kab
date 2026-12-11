"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parse = parse;
const errors_1 = require("../domain/errors");
function parse(schema, data) {
    const result = schema.safeParse(data);
    if (!result.success) {
        throw new errors_1.ValidationError(result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })));
    }
    return result.data;
}
