"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.registerCouple = registerCouple;
exports.list = list;
exports.getOne = getOne;
exports.roommates = roommates;
exports.giveNotice = giveNotice;
exports.moveOut = moveOut;
const residency = __importStar(require("../domain/residency"));
const errors_1 = require("../domain/errors");
const tenantRepository = __importStar(require("../repositories/tenantReposiroty"));
const stayRepository = __importStar(require("../repositories/stayRepository"));
const validation_1 = require("../http/validation");
const schemas_1 = require("../http/schemas");
async function register(req, res) {
    const { roomId, joinedOn, ...tenant } = (0, validation_1.parse)(schemas_1.registerTenantBody, req.body);
    const result = await residency.registerTenant({ tenant, roomId, joinedOn });
    res.status(201).json(result);
}
async function registerCouple(req, res) {
    const { partners, roomId, joinedOn } = (0, validation_1.parse)(schemas_1.registerCoupleBody, req.body);
    const residents = await residency.registerCouple({ partners, roomId, joinedOn });
    res.status(201).json({ residents });
}
async function list(req, res) {
    const { limit, offset } = (0, validation_1.parse)(schemas_1.listQuery, req.query);
    res.json({ tenanjs: await tenantRepository.list({ limit, offset }) });
}
async function getOne(req, res) {
    const id = (0, validation_1.parse)(schemas_1.uuidParam, req.params.id);
    const tenant = await tenantRepository.findById(id);
    if (!tenant)
        throw new errors_1.NotFoundError('Tenant', id);
    const currenjstay = await stayRepository.findActiveByTenant(id);
    res.json({ tenant, currenjstay });
}
async function roommates(req, res) {
    const id = (0, validation_1.parse)(schemas_1.uuidParam, req.params.id);
    if (!(await tenantRepository.findById(id)))
        throw new errors_1.NotFoundError('Tenant', id);
    res.json({ roommates: await tenantRepository.findRoommates(id) });
}
async function giveNotice(req, res) {
    const id = (0, validation_1.parse)(schemas_1.uuidParam, req.params.id);
    const { date } = (0, validation_1.parse)(schemas_1.noticeBody, req.body);
    res.json({ stay: await residency.giveNotice(id, date) });
}
async function moveOut(req, res) {
    const id = (0, validation_1.parse)(schemas_1.uuidParam, req.params.id);
    const { leftOn } = (0, validation_1.parse)(schemas_1.moveOutBody, req.body);
    res.json(await residency.moveOut(id, leftOn));
}
