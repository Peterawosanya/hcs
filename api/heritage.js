import {gateway} from '../backend/function.mjs';
export default {fetch:gateway(process.env)};