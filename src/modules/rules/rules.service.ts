import { Injectable, NotFoundException, type OnModuleInit } from "@nestjs/common";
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
    private readonly activeBySensor = new Map<string, Map<string, Rule>>();
    private readonly pendingUpdates = new Map<string, Promise<Rule>>();

    constructor(
        @InjectModel(Rule.name) private ruleModel: Model<RuleDocument>
    ) { }

    async onModuleInit(): Promise<void> {
        const rules = await this.ruleModel.find({ enabled: true });
        for (const rule of rules) this.indexRule(rule);
    }

    private indexRule(rule: RuleDocument): void {
        const entityId = rule.trigger?.entityId;
        if (!entityId) return;
        const rules = this.activeBySensor.get(entityId) ?? new Map<string, Rule>();
        const id = rule._id.toHexString();
        if (rule.enabled) rules.set(id, rule);
        else rules.delete(id);

        if (rules.size) this.activeBySensor.set(entityId, rules);
        else this.activeBySensor.delete(entityId);
    }

    matchStateChange(entityId: string, before?: string, after?: string): Rule[] {
        const rules = this.activeBySensor.get(entityId);
        if (!rules) return [];
        return [...rules.values()].filter(rule => matchesTrigger(rule.trigger, before, after));
    }

    async create(rule: Omit<Rule, 'id'>): Promise<Rule> {
        const input = validate(entryRuleSchema, rule);
        const newRule = new this.ruleModel(input);
        const saved = await newRule.save();
        this.indexRule(saved);
        return saved;
    }

    async list({ enabled }: RulesListQuery = {}): Promise<Rule[]> {
        return await this.ruleModel.find(enabled === undefined ? {} : { enabled });
    }

    async update(id: string, status: boolean): Promise<Rule> {
        // Keep writes and index updates in the same order for concurrent requests on one rule.
        const key = id.toLowerCase();
        const previous = this.pendingUpdates.get(key);
        const write = () => this.saveStatus(key, status);
        const pending = previous ? previous.then(write, write) : write();
        this.pendingUpdates.set(key, pending);
        try {
            return await pending;
        } finally {
            if (this.pendingUpdates.get(key) === pending) this.pendingUpdates.delete(key);
        }
    }

    private async saveStatus(id: string, status: boolean): Promise<Rule> {
        const rule = await this.ruleModel.findByIdAndUpdate(
            id, { $set: { enabled: status } }, { returnDocument: 'after' },
        );
        if (!rule) throw new NotFoundException('Правило не найдено');
        this.indexRule(rule);
        return rule;
    }
}
