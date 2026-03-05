/*
* ABA
* BCB
* ABA
* */

import {FileReader} from "../file/FileReader";

const coolDownMap: Set<string> = new Set<string>()
export class ObsidianElevator{

	public static init(){
		colorLog("green", "拓展功能 黑曜石电梯 已启用")
		mc.listen("onUseItemOn", (player, item, block, side, pos) => {
			if (coolDownMap.has(player.xuid)) return;
			coolDownMap.add(player.xuid);
			if (block.type != FileReader.configs.get("obsidian_elevator_C")) {
				coolDownMap.delete(player.xuid);
				return;
			}
			if (!this.verifyStructure(block.pos)) {
				coolDownMap.delete(player.xuid);
				return;
			}
			player.sendText(`${Format.Green}结构正确${Format.Clear} - ${Format.LightPurple}黑曜石电梯${Format.Clear}`, TextMessageType.tip);
			this.elevatorLogic(player, block.pos);
		});
	}

	public static verifyStructure(pos: IntPos): boolean{
		const AType = FileReader.configs.get("obsidian_elevator_A");
		const BType = FileReader.configs.get("obsidian_elevator_B");
		for (const a of [
			mc.getBlock(mc.newIntPos(pos.x + 1, pos.y, pos.z + 1, pos.dimid)),
			mc.getBlock(mc.newIntPos(pos.x - 1, pos.y, pos.z + 1, pos.dimid)),
			mc.getBlock(mc.newIntPos(pos.x + 1, pos.y, pos.z - 1, pos.dimid)),
			mc.getBlock(mc.newIntPos(pos.x - 1, pos.y, pos.z - 1, pos.dimid)),
		]){
			if (a?.type != AType) return false;
		}
		for (const b of [
			mc.getBlock(mc.newIntPos(pos.x + 1, pos.y, pos.z, pos.dimid)),
			mc.getBlock(mc.newIntPos(pos.x - 1, pos.y, pos.z, pos.dimid)),
			mc.getBlock(mc.newIntPos(pos.x, pos.y, pos.z + 1, pos.dimid)),
			mc.getBlock(mc.newIntPos(pos.x, pos.y, pos.z - 1, pos.dimid)),
		]){
			if (b?.type != BType) return false;
		}
		return true;
	}

	public static elevatorLogic(player: Player, pos: IntPos){
		const scope: number = FileReader.configs.get("obsidian_elevator_scope");
		const elevatorLevels: IntPos[] = [];
		const blockRange: Block[] = [];
		for (let i = 0 - scope; i <= scope; i ++){
			blockRange.unshift(
				mc.getBlock(
					mc.newIntPos(
						pos.x,
						pos.y + i,
						pos.z,
						pos.dimid
					)
				)!
			);
		}
		blockRange.forEach(block => {
			if (block.type == FileReader.configs.get("obsidian_elevator_C")){
				if (!this.verifyStructure(block.pos)) return;
				elevatorLevels.push(block.pos);
			}
		});
		const gui = mc.newSimpleForm()
			.setTitle(`${Format.LightPurple}黑曜石电梯${Format.Clear}`)
			.setContent(`点击下方的按钮进行升降\n${Format.Yellow}黑曜石电梯检索范围: +-${scope}格`)
			.addDivider();
		elevatorLevels.forEach((p, index) => {
			gui.addButton(`Y - ${Format.Aqua}${p.y}${Format.Clear} 层级${index + 1}`);
		});
		player.sendForm(gui, (pl, id) => {
			if (id == null) {
				coolDownMap.delete(pl.xuid);
				return;
			}
			const tpPos = elevatorLevels[id];
			tpPos.y += 1;
			pl.teleport(tpPos, pl.direction);
			pl.sendText(`${Format.Green}成功传送至层级${id + 1}${Format.Clear}`, TextMessageType.tip);
			coolDownMap.delete(pl.xuid);
		});
	}
}

