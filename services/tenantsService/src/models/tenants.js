const mongoose = require('mongoose')

const tenantSchema = new mongoose.Schema({
    name:{type:String,required:true},
    phone:{type:Number,required:true},
    address:{type: String},
    occupation:{type: String},
    aadhar:{type: Number},
    doj:{type: Date, required: true},
    email:{type: String},
    room:{type:Number,required:true},
    roomtype:{ type: String,
        enum: ["single", "double", "triple"],
        default: "double"},
    payment_dt:{type: String, required: true},
    paid:{type: Boolean, required: true},
    due:{type: Number},
})

const tenants = new mongoose.model('tenants', tenantSchema);
module.exports = tenants;

/*Name
Phone no
Address
Occupation
Aadhar
Date of joining
Deposit
Room no
Partner
Payment date:
Paid/Not paid
Due for days(if not paid)*/