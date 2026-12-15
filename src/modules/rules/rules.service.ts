import { Injectable, type OnModuleInit } from "@nestjs/common";
import { Model } from "mongoose";
import { Rule, RuleDocument } from "./schemas/rule.schems.js";
import { InjectModel } from "@nestjs/mongoose";
import { validate } from "../../app.helpers.js";
import { entryRuleSchema } from "./rule.validation.js";
import { matchesTrigger } from "./matches-trigger.js";

interface RulesListQuery {
    enabled?: boolean;
}

@Injectable()
export class RulesService implements OnModuleInit {
    private readonly activeBySensor = new Map<string, Rule[]>();

    constructor (
        @InjectModel(Rule.name) private ruleModel: Model<RuleDocument>
    ) {}

    async onModuleInit(): Promise<void> {
        const rules = await this.ruleModel.find({ enabled: true }).exec();
        for (const rule of rules) this.indexRule(rule);
    }

    private indexRule(rule: Rule): void {
        const entityId = rule.trigger?.entityId;
        if (!rule.enabled || !entityId) return;
        const rules = this.activeBySensor.get(entityId);
        if (rules) rules.push(rule);
        else this.activeBySensor.set(entityId, [rule]);
    }

    matchStateChange(entityId: string, before?: string, after?: string): Rule[] {
        const rules = this.activeBySensor.get(entityId);
        return rules?.filter(rule => matchesTrigger(rule.trigger, before, after)) ?? [];
    }

    async create (rule: Omit<Rule, 'id'>): Promise<Rule> {
        const input = validate(entryRuleSchema, rule);
        const newRule = new this.ruleModel(input);
        const saved = await newRule.save();
        this.indexRule(saved);
        return saved;
    }

    list({ enabled }: RulesListQuery = {}): Promise<Rule[]> {
        return this.ruleModel.find(enabled === undefined ? {} : { enabled }).exec();
    }
}
