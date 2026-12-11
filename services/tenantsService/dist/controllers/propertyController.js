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
exports.list = list;
exports.listRentPlans = listRentPlans;
exports.setRentPlan = setRentPlan;
exports.listRooms = listRooms;
exports.createRoom = createRoom;
exports.changeCapacity = changeCapacity;
const rooms = __importStar(require("../domain/rooms"));
const errors_1 = require("../domain/errors");
const propertyRepository = __importStar(require("../repositories/propertyRepository"));
const roomRepository = __importStar(require("../repositories/roomRepository"));
const validation_1 = require("../http/validation");
const schemas_1 = require("../http/schemas");
async function requireProperty(id) {
    const property = await propertyRepository.findById(id);
    if (!property)
        throw new errors_1.NotFoundError('Property', id);
    return property;
}
async function list(_req, res) {
    res.json({ properties: await propertyRepository.list() });
}
async function listRentPlans(req, res) {
    const id = (0, validation_1.parse)(schemas_1.intParam, req.params.id);
    await requireProperty(id);
    res.json({ rentPlans: await propertyRepository.listRentPlans(id) });
}
async function setRentPlan(req, res) {
    const id = (0, validation_1.parse)(schemas_1.intParam, req.params.id);
    const sharing = (0, validation_1.parse)(schemas_1.intParam, req.params.sharing);
    const { monthlyRent } = (0, validation_1.parse)(schemas_1.rentBody, req.body);
    res.json({ rentPlan: await rooms.setRentPlan(id, sharing, monthlyRent) });
}
async function listRooms(req, res) {
    const id = (0, validation_1.parse)(schemas_1.intParam, req.params.id);
    await requireProperty(id);
    res.json({ rooms: await roomRepository.listOccupancyByProperty(id) });
}
async function createRoom(req, res) {
    const propertyId = (0, validation_1.parse)(schemas_1.intParam, req.params.id);
    const { roomNo, capacity } = (0, validation_1.parse)(schemas_1.createRoomBody, req.body);
    res.status(201).json({ room: await rooms.createRoom({ propertyId, roomNo, capacity }) });
}
async function changeCapacity(req, res) {
    const id = (0, validation_1.parse)(schemas_1.intParam, req.params.id);
    const { capacity } = (0, validation_1.parse)(schemas_1.capacityBody, req.body);
    res.json({ room: await rooms.changeRoomCapacity(id, capacity) });
}
