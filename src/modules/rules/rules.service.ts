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
    private readonly activeBySensor = new Map<string, Map<string, RuleDocument>>();
    private readonly pendingWrites = new Map<string, Promise<unknown>>();

    constructor(
        @InjectModel(Rule.name) private ruleModel: Model<RuleDocument>
    ) { }

    async onModuleInit(): Promise<void> {
        const rules = await this.ruleModel.find({ enabled: true });
        for (const rule of rules) this.indexRule(rule);
    }

    private indexRule(rule: RuleDocument, active = rule.enabled): void {
        const entityId = rule.trigger?.entityId;
        if (!entityId) return;
        const rules = this.activeBySensor.get(entityId) ?? new Map<string, RuleDocument>();
        const id = rule._id.toHexString();
        if (active) rules.set(id, rule);
        else rules.delete(id);

        if (rules.size) this.activeBySensor.set(entityId, rules);
        else this.activeBySensor.delete(entityId);
    }

    matchStateChange(entityId: string, before?: string, after?: string): RuleDocument[] {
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

    private async enqueueWrite<T>(id: string, write: (key: string) => Promise<T>): Promise<T> {
        const key = id.toLowerCase();
        const previous = this.pendingWrites.get(key);
        const run = () => write(key);
        const pending = previous ? previous.then(run, run) : run();
        this.pendingWrites.set(key, pending);
        try {
            return await pending;
        } finally {
            if (this.pendingWrites.get(key) === pending) this.pendingWrites.delete(key);
        }
    }

    update(id: string, status: boolean): Promise<Rule> {
        return this.enqueueWrite(id, async key => {
            const rule = await this.ruleModel.findByIdAndUpdate(
                key, { $set: { enabled: status } }, { returnDocument: 'after' },
            );
            if (!rule) throw new NotFoundException('Правило не найдено');
            this.indexRule(rule);
            return rule;
        });
    }

    delete(id: string): Promise<void> {
        return this.enqueueWrite(id, async key => {
            const rule = await this.ruleModel.findByIdAndDelete(key);
            if (!rule) throw new NotFoundException('Правило не найдено');
            this.indexRule(rule, false);
        });
    }
}
