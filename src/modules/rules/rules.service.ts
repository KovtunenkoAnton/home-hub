import { Injectable } from "@nestjs/common";
import { Model } from "mongoose";
import { Rule, RuleDocument } from "./schemas/rule.schems.js";
import { InjectModel } from "@nestjs/mongoose";
import { validate } from "../../app.helpers.js";
import { entryRuleSchema } from "./rule.validation.js";

@Injectable()
export class RulesService {
    constructor (
        @InjectModel(Rule.name) private ruleModel: Model<RuleDocument>
    ) {}

    async create (rule: Omit<Rule, 'id'>): Promise<Rule> {
        const input = validate(entryRuleSchema, rule);
        const newRule = new this.ruleModel(input);
        return newRule.save();
    }
}