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
exports.apiRouter = void 0;
const express_1 = require("express");
const tenants = __importStar(require("../controllers/tenantController"));
const properties = __importStar(require("../controllers/propertyController"));
exports.apiRouter = (0, express_1.Router)();
exports.apiRouter.post('/tenants', tenants.register);
exports.apiRouter.post('/tenants/couples', tenants.registerCouple);
exports.apiRouter.get('/tenants', tenants.list);
exports.apiRouter.get('/tenants/:id', tenants.getOne);
exports.apiRouter.get('/tenants/:id/roommates', tenants.roommates);
exports.apiRouter.post('/tenants/:id/notice', tenants.giveNotice);
exports.apiRouter.post('/tenants/:id/move-out', tenants.moveOut);
exports.apiRouter.get('/properties', properties.list);
exports.apiRouter.get('/properties/:id/rent-plans', properties.listRentPlans);
exports.apiRouter.put('/properties/:id/rent-plans/:sharing', properties.setRentPlan);
exports.apiRouter.get('/properties/:id/rooms', properties.listRooms);
exports.apiRouter.post('/properties/:id/rooms', properties.createRoom);
exports.apiRouter.patch('/rooms/:id', properties.changeCapacity);
